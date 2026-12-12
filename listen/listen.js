// Album Library — Listening Room: vinyl's 3D deck (MIT, Guillermo Rauch) driven by Roon.
// The record's grooves are laid out from the album's track list (one band per track, a wider gap between),
// the needle follows Roon's playback, and dropping the needle plays from that spot.
import './conn.js?v=2'; /* Analog Play Connect 찾기 (형 2026-12-05) */
import './am-shim.js?v=40'; /* Apple Music (형 2026-12-07): ?am=1 이면 MusicKit으로 재생 — 데모보다 먼저: 마지막이 Apple Music이면 주소를 그 앨범으로 바꿔 둠 */ import './demo-shim.js?v=sm41'; import './myalbums.js?v=24'; /* 내 앨범 (형 2026-12-11) */ /* ?demo=1: 서버 없이 무료 음원으로 재생 (형 2026-11-29) — 다른 import보다 먼저 */
import { Renderer, DJF, CPF } from './vinyl/render.js?v=cp233';
import { setCover, setVintage, setLabelInfo, setSide, setNoSide } from './vinyl/label.js?v=vl21' /* render.js와 같은 v 필수: 다르면 모듈이 둘로 갈려 라벨이 빔 */;
import { TapeRenderer, TAPE, TAPE_FIN } from './cd/render-tape.js?v=an66';
import { Cd2Renderer, CD2 } from './cd/render-cd2.js?v=cs14';
import { Cd3Renderer } from './cd/render-cd3.js?v=p36';
import { Tape2Renderer, TAPE2 } from './cd/render-tape2.js?v=k66';
import { Tape3Renderer, TAPE3 } from './cd/render-tape3.js?v=w6';
import { CdRenderer, CD } from './cd/render-cd.js?v=cs14r';
import { INK_KEYS, drawInk } from './cd/cd-ink.js?v=3';
import { RadioRenderer, RADIO, radioFx } from './cd/render-radio.js?v=pw5';
import { Tuner, STATIONS } from './radio/tuner.js?v=wh7';
import { DabRenderer, DAB } from './cd/render-digital.js?v=d76m';
import { TvRenderer, TV } from './cd/render-tv.js?v=t108m';
import { Tv2Renderer, TV2 } from './cd/render-tv2.js?v=v26m';
import { TvOverlay } from './tv/overlay.js?v=t19';
import { createSfx, sfxLevel } from './sfx.js?v=7';
import './settings.js?v=51'; /* 설정 창 (형 2026-12-04) */
import './i18n.js?v=95'; /* 화면 글자 번역 — 설정 창 Language를 따라감 (형 2026-12-04) */
import { TAU } from './vinyl/dsp.js';
import { R_DISC, R_LEADIN, R_PROGRAM, R_PROGRAM_MIN, R_LOCK, R_LABEL, TAB_PER_REV, W33, PIVOT_X, PIVOT_Y, ALPHA_REST, ALPHA_REST_M,
  alphaForRadius, stylusXY, grooveRadius, thetaForRadius } from './vinyl/geometry.js?v=rs1';

const $ = (id) => document.getElementById(id), O = location.origin;
const Q = new URLSearchParams(location.search);
window.__apAngles = await Promise.race([fetch('./angles.json?t=' + Date.now(), { cache: 'no-store' }).then((r) => (r.ok ? r.json() : {})).catch(() => ({})), new Promise((r) => setTimeout(() => r({}), 1500))]); /* 형이 '이 각도 저장'으로 정한 첫 화면 각도 (형 2026-12-06) — 코드에 적힌 값보다 우선 */
const norm = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9가-힣]+/g, '');
const fmt = (s) => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
// The Classical Atlas에서 열면(src=atlas): Roon 서버는 8794, 음반 정보·재생 시작은 부모 창(Atlas 상세창)이 맡음 (형 2026-11-28)
// 공개용(src=pub): 방문자 컴퓨터의 Roon 연결 프로그램(0.6.0+, 부모 창의 ATLAS_HB = 127.0.0.1:8795 또는 중계소)으로 (형 2026-11-29)
const DEMO = Q.get('demo') === '1', AM = Q.get('am') === '1'; /* AM: Apple Music 앨범 — 이 기기 브라우저에서 재생, Roon 안 거침 */ const PUB = Q.get('src') === 'pub', ATLAS = Q.get('src') === 'atlas' || PUB;
const RL = PUB ? (() => { try { return String(parent.ATLAS_HB || 'http://127.0.0.1:8795'); } catch (e) { return 'http://127.0.0.1:8795'; } })() : ATLAS ? 'http://' + (location.hostname || '127.0.0.1') + ':8794' : DEMO || AM || window.apHome ? O + '/rl' : (window.apConnBase() || O + '/rl'); /* 공개 주소: Analog Play Connect (형 2026-12-05) */
let pubOk = !PUB; // 공개용: 연결 프로그램 0.6.0+가 켜져 있어야 재생
// 메인 화면 칸(mini=1): 지금 Roon에서 나오는 음반을 작은 턴테이블로만 보여 줌 — 조작·소리 없음. now=1: 지금 나오는 음반으로 방을 엶 (형 2026-11-29)
const MINI = Q.get('mini') === '1', NOWM = MINI || Q.get('now') === '1';
const RPEND = Q.get('rp') === '1'; /* Roon 앨범을 골라 올려만 둠 — 바늘·재생 버튼을 누를 때 Roon 재생 (형 2026-12-04) */
const rpInfo = () => { try { return JSON.parse(localStorage.getItem('apRoonPend') || 'null'); } catch (e) { return null; } };
if (MINI) document.documentElement.classList.add('mini');
// 아이폰 가로(phone=1, 형 2026-11-29): 화면 가득 턴테이블만 — 보기·색·소리 메뉴 없이 아날로그 조작만, 세로로 돌리면 부모 창이 닫음(음악은 계속)
const PHONE = Q.get('phone') === '1'; if (PHONE) document.documentElement.classList.add('phone');
const sfx = createSfx({ phone: PHONE, getAC: audio }); window.__sfx = sfx;
/* 햅틱 (형 2026-12-09 '너가 하자는대로'): 아이폰 앱 안에서만, 사람이 직접 만질 때만(auto 아님) — 효과음 자리마다 손에 오는 진동.
   세기: 1 아주 약한 틱(노브·다이얼 눈금) · 2 딸깍(단추·레버) · 3 툭(뚜껑·전원·바늘) · 4 철컥(카세트 건반). 효과음 설정과 따로 (소리 꺼도 진동은 남음).
   없애려면 hap() 안을 비우면 됨 */
const HAP = { detent: 1, dabtick: 1, tvdial: 1, tv2dial: 1, lpkey: 2, cd1key: 2, cd2key: 2, radkey: 2, dabkey: 2, tvkey: 2, lever: 2, cue: 2, unlatch: 2, lidOpen: 3, lidClose: 3, open: 3, close: 3, seat: 3, eject: 3, onAmp: 3, offAmp: 3, onT2: 3, offT2: 3, onRad: 3, offRad: 3, onDab: 3, offDab: 3, onTv: 3, offTv: 3, onTv2: 3, offTv2: 3, t1key: 4, t2key: 4 };
const hap = (n) => { try { const h = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.apHaptic; if (h && n) h.postMessage(n); } catch (e) {} };
const snd = (k, auto) => { if (!auto) hap(HAP[k]); return sfx.play(k, auto); };
/* 아이폰: 바닥·지평선 없이 기기마다 단색 배경 (형 2026-12-04) — LP 검정 · CD 주황 · TAPE 남색 · RADIO 보라 · TV 진회색 */
const BGC = { lp: [0.035, 0.035, 0.038], cd: [0.80, 0.36, 0.10], tape: [0.085, 0.15, 0.31], radio: [0.215, 0.125, 0.33], dab: [0.215, 0.125, 0.33], tv: [0.165, 0.165, 0.175] };
/* COLOR 아래에서 고르면 모든 기기에 그 배경 하나로 (형 2026-12-04), AUTO = 기기마다 다르게 */
const BGP = { black: BGC.lp, blue: [21 / 255, 104 / 255, 220 / 255], red: [214 / 255, 15 / 255, 28 / 255], orange: [224 / 255, 98 / 255, 26 / 255], green: [18 / 255, 128 / 255, 60 / 255], navy: [28 / 255, 42 / 255, 90 / 255], purple: [28 / 255, 42 / 255, 90 / 255], pink: [208 / 255, 42 / 255, 104 / 255] }; let bgPick = '';   /* 형 2026-12-10 'Off가 네이비야?': 12/4 COLOR 배경 고르기 단추는 이미 없음 — 남아 있던 옛 저장값(navy 등) 때문에 Off인데 남색이 나옴 → 지우고 기기별 원래 배경(LP 검정 등)으로 */
/* 바닥 색 시험 (형 2026-12-04): ?floor=orange 등 — 데스크탑 바닥(0.020,0.020,0.022)만 그 색으로. 주소에 붙일 때만 */
{ const FT = { orange: [0.060, 0.022, 0.006], red: [0.055, 0.006, 0.008], blue: [0.006, 0.020, 0.060], green: [0.006, 0.036, 0.014], purple: [0.026, 0.012, 0.060], wood: [0.045, 0.024, 0.012], cream: [0.060, 0.052, 0.040] }[Q.get('floor')];
  if (FT) { const P = WebGL2RenderingContext.prototype, o = P.uniform3fv; P.uniform3fv = function (loc, v) { if (v && v.length === 3 && Math.abs(v[0] - 0.020) < 1e-6 && Math.abs(v[1] - 0.020) < 1e-6 && Math.abs(v[2] - 0.022) < 1e-6) v = FT; return o.call(this, loc, v); }; } }
/* 데스크탑 ILLUST·LINE 배경 5색 (형 2026-12-04) — 맑은 색만, 기본 검정 */
const DBG = { black: BGC.lp, navy: [0x1c / 255, 0x2a / 255, 0x5a / 255], /* 네이비 = 기기 네이비 색 점 (형 2026-12-04) */ blue: BGP.blue, green: BGP.green, orange: [0xe9 / 255, 0x6b / 255, 0x0c / 255], /* #e96b0c 형 지정 */ purple: BGP.purple, white: [1, 1, 1] }; /* 흰색 추가 (형 2026-12-04) */ /* 주황 = 주황 기기 윗판 색 그대로 (형 2026-12-04) */ let dbgPick = 'black'; try { dbgPick = localStorage.getItem('alToonBg') || 'black'; } catch (e) {} if (!DBG[dbgPick]) dbgPick = 'black';
const monoBg = () => { try { return monoK ? MONOS[monoK].bg : null; } catch (e) { return null; } };   /* 한 색 모드 배경 (형 2026-12-07) — LP만 */
const bgNow = () => { if (motK && MOT_BG[motK]) return MOT_BG[motK]; /* 모션 배경의 바탕색 (사파리 막대도) */ const M = monoBg(); if (M) return M; if (!PHONE) return DBG[dbgPick]; let d = 'lp'; try { d = deck; } catch (e) {} return BGP[bgPick] || BGC[d] || BGC.lp; };
const bgCss = (C) => 'rgb(' + C.map((v) => Math.round(v * 255)).join(',') + ')';
if (!MINI) { const flat = () => { if (PHONE) { try { return !!(monoK || motK); } catch (e) { return true; } }   /* 형 2026-12-10 'Off는 PC 배경처럼 조명 따라 그림자 지는 바닥': 아이폰도 Off(색·모션 없음)면 데스크탑과 같은 3D 바닥 */ if (motK === 'sky') return true; /* 데스크탑 3D도 Sky를 고르면 바닥 없이 하늘 + 기기 그림자 (형 2026-12-08) */ try { return toon >= 1; } catch (e) { return false; } }; /* 데스크탑: ILLUST·LINE일 때만 바닥 없이 단색 배경 (형 2026-12-04: 조명이 없으니 색이 잘 먹음) */ Object.defineProperty(window, '__shotBare', { get: flat, configurable: true }); let bgD = ''; const P = WebGL2RenderingContext.prototype, o = P.clearColor; P.clearColor = function (r, g, b, al) { if (al !== 1) return o.call(this, r, g, b, al); { const bp = document.getElementById('bgPre'); if (bp) bp.remove(); } /* 3D가 그리기 시작하면 첫 칠 규칙은 뺌 */ if (PHONE) document.documentElement.classList.toggle('offbg', !flat());   /* 아이폰 Off 바닥 빛 웅덩이 켜기 */ if (!flat()) { if (bgD) { bgD = ''; document.documentElement.style.background = document.body.style.background = ''; } const Mb = monoBg(); if (Mb) return o.call(this, Mb[0] * 0.55, Mb[1] * 0.55, Mb[2] * 0.55, al); /* 한 색 모드: 바닥 너머도 그 색 */ return o.call(this, r, g, b, al); } const C = bgNow(), c = bgCss(C); if (c !== bgD) { bgD = c; document.documentElement.style.background = document.body.style.background = c; try { if (c.length < 400) { localStorage.setItem('apBgPaint', c); localStorage.setItem('apBgPaintK', monoK || ''); } if (monoK) { let k = monoK; if (k === 'cycle') { const ph = (Math.max(0, Date.now() - CYC_T0) / CYC_MS) % CYC.length, i = Math.floor(ph); k = ph - i < 0.3 ? CYC[i] : ''; } if (k) { const mp = JSON.parse(localStorage.getItem('apBgMap2') || '{}'), key = (motK || '') + '|' + k, b4 = JSON.stringify(mp); mp[key] = c; if (motK) { if (mp[motK + '|fix'] && mp[motK + '|last'] && mp[motK + '|last'] !== c) delete mp[motK + '|fix']; /* 색 따라 바뀌게 된 배경이면 '고정' 표시 지움 */ mp[motK + '|last'] = c; if (Object.keys(mp).some((x) => x !== key && x.startsWith(motK + '|') && !/\|(last|fix)$/.test(x) && mp[x] === c)) mp[motK + '|fix'] = 1; } const af = JSON.stringify(mp); if (af !== b4) localStorage.setItem('apBgMap2', af); } } /* 형 12/11 '검정·다른 색이 잠깐': 배경(모션)·색마다 실제 바탕색을 기억 — Bokeh처럼 색과 상관없는 배경은 그 바탕 그대로 → 첫 화면 어둡게 사라지기·감상실 첫 칠을 그 색으로 */ } catch (e) {} /* 형 2026-12-11 '앨범 고르면 검은 화면': 다음에 열 때 이 바탕색을 먼저 칠함 */ document.documentElement.style.setProperty('--bgc', c); /* 로고 가운데 = 바탕색 (형 2026-12-04) */ } let ln = false; try { ln = toon === 2; } catch (e) {} if (ln) { if (!lineGL) queueMicrotask(linePost); lineGL = this; return o.call(this, LINE_P, LINE_P, LINE_P, 1); } floorSh = this; return o.call(this, C[0], C[1], C[2], 1); };
  const oc = P.clear; P.clear = function (m) { oc.call(this, m); if (floorSh === this && (m & 0x4000)) { floorSh = null; if (motK === 'pile') try { pileBg(this); } catch (e) { if (!pileBg.err) { pileBg.err = 1; console.error(e); setTimeout(() => { throw e; }); }   /* dbg=1 화면에 오류가 뜨게 */ } else if (motK) try { motionBg(this); } catch (e) { if (!motionBg.err) { motionBg.err = 1; console.error(e); } } try { floorShadow(this); } catch (e) { if (!floorShadow.err) { floorShadow.err = 1; console.error(e); } } } }; }
/* 모션 배경 (형 2026-12-08): 별밤 + The Classical Atlas 스킨 Lights·Sky를 옮겨 옴('우주만 맘에 듦', 빛망울·불꽃은 뺌). 영상 파일 없이 바탕 칠한 직후 화면 전체에 직접 그림. 바닥 없는 화면만(아이폰 전부, 데스크탑 ILLUST). localStorage apMotion. 끄기 = SET에서 같은 칸 다시 누르기 또는 색 고르기 */
Object.defineProperty(window, '__apSmoke', { get: () => { try { return !!(motK || monoK); } catch (e) { return false; } }, configurable: true });   /* 투명 몸체 스모크 켜기: 모션·색이 켜졌을 때 (형 2026-12-10) */ Object.defineProperty(window, '__apSmokeCol', { get: () => { try { const c = (motK && MOT_BG[motK]) || monoBg(); return c && c.length === 3 ? c : null; } catch (e) { return null; } }, configurable: true });   /* 형 2026-12-10 '투명이 배경과 따로 놂 → 1번': 연기색 대신 바탕색으로 물든 유리 */
const AP_DEF = (() => { try { return PHONE && !localStorage.getItem('apBgSet') && !localStorage.getItem('apMotion');   /* 첫 화면에서 색을 골라 둬도 효과는 기본으로 켬 */ } catch (e) { return false; } })();   /* 형 2026-12-10: 아이폰 처음 기본 = Lightning 효과만, 색은 첫 화면 색 (한 번이라도 고르면 apBgSet 표시 → 그 뒤엔 고른 대로, Off 포함) */
var motK = (() => { try { const v = localStorage.getItem('apMotion') || (AP_DEF ? 'bolt' : ''); return ['bokeh', 'gold', 'bolt', 'staff', 'wfall', 'pile', 'mine', 'parade', 'graf', 'blk'] /* star·ring·grid 숨김 (형 2026-12-10) */.includes(v) /* Glow 뺌 (형 2026-12-10 '별로, 좀 더 연구'): 셰이더 uK 16은 남김, 다시 켜려면 여기와 모션 목록에 'glow' */ /* 형 2026-12-10 'Studio EQ 아래만 불빛 어색 → 삭제': 목록·허용에서 뺌(셰이더 uK 14는 남김). 다시 켜려면 여기와 모션 목록에 'eq' 넣기 */   /* 형 2026-12-10: 지울 건 작은 불빛(Lights)이었음 → Lights 빼고 Bokeh 되살림. Lights 다시 켜려면 'lights' 넣기 */   /* 형 2026-12-09: Analog 뺌(다시 켜려면 'analog' 넣기), 내 사진 'mine' 추가 */ ? v : ''; } catch (e) { return ''; } })(), motProg, MOT_BG = { parade: [0.173, 0.408, 0.902], grid: [0.173, 0.408, 0.902], graf: [0.04, 0.03, 0.05], blk: [0.173, 0.408, 0.902], glow: [0.05, 0.02, 0.10], wfall: [0.03, 0.05, 0.12], eq: [0.018, 0.016, 0.02], staff: [0.05, 0.09, 0.25], bokeh: [0, 0, 0], burst: [0.93, 0.95, 0.84], gold: [0.45, 0.0, 0.05], bolt: [0.84, 0.04, 0.22], ring: [0, 0, 0], deq: [0, 0, 0], analog: [0.06, 0.06, 0.06], mine: [0.05, 0.05, 0.05], wave: [0.02, 0.04, 0.09], earth: [0, 0, 0], hall: [0.08, 0.016, 0.04], jazz: [0.043, 0.027, 0.02], spec: [0.027, 0.027, 0.05], lights: [0, 0, 0], sky: [0.04, 0.07, 0.16], star: [0.035, 0.05, 0.10] };
/* Sky: 저녁놀 → 밤(별·유성) → 새벽 → 낮 → 저녁. Atlas는 하루 4분 → 여기선 2분 (형 '시간 좀 빠르게') */
var SKY_DAY = 60 /* 형 2026-12-08 "더 빠르게": 2분 → 1분 */, SKY_K = [[0, '#03050d', '#0a1228'], [4, '#04071a', '#0d1630'], [5, '#141c3e', '#5a3a5e'], [6, '#2e4a82', '#e8956a'], [7, '#24508e', '#7f9fcf'], [9, '#173f78', '#4f80bd'], [15, '#173f78', '#4f80bd'], [17, '#23467f', '#c98a62'], /* 낮을 한 톤 짙게·회색기 없이 (형 2026-12-08 '밝은 낮엔 허옇게 보여 어색') */ [18, '#2a1d5e', '#e0744a'], [19, '#170f3c', '#7a3f5a'], /* 노을 위는 짙은 보라 (형 2026-12-08) */ [20, '#080b1e', '#1a1d3a'], [22, '#03050d', '#0a1228'], [24, '#03050d', '#0a1228']].map(([h, a, b]) => [h, [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16) / 255), [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16) / 255)]), skyMet = null, skyNext = 3, skyT0 = 0;
function skyNow(t) { const h = (17.5 + t / SKY_DAY * 24) % 24; /* 켜자마자 저녁놀부터 */ let top = SKY_K[0][1], bot = SKY_K[0][2]; for (let i = 0; i < SKY_K.length - 1; i++) { const A = SKY_K[i], B = SKY_K[i + 1]; if (h >= A[0] && h <= B[0]) { const f = (h - A[0]) / (B[0] - A[0] || 1); top = A[1].map((v, j) => v + (B[1][j] - v) * f); bot = A[2].map((v, j) => v + (B[2][j] - v) * f); break; } }
  const n = h >= 20.5 || h < 4 ? 1 : h < 6 ? 1 - (h - 4) / 2 : h > 18.5 ? (h - 18.5) / 2 : 0; return { top, bot, n }; }
/* 스펙트럼 막대 (형 2026-12-08 '선택한 사람만 모션그래픽 바탕으로'): 고른 사람만 보는 장식. Apple Music·Roon은 소리 데이터를 안 줘서 실제 소리 분석이 아님 — 재생 중이면 낮음·중간·높음이 따로 튀고, 멈추면 낮게 가라앉음.
   바꿀 수 있는 값: n 막대 수(최대 64), c0·c1 왼쪽·오른쪽 색, w 막대 폭(칸 대비 0~1), glow 빛 번짐 세기 */
var specPk = new Float32Array(64), specHold = new Float32Array(64), SPEC = { n: 32, c0: '#ff2bd6', c1: '#22e4ff', w: 0.62, glow: 1.0 }, specV = new Float32Array(64), specLast = 0, specAmp = 0;
function specStep(T) { const dt = Math.min(0.1, Math.max(0, T - (specLast || T))); specLast = T; let on = false; try { on = !!(now && now.state === 'playing') || !!(typeof tuner !== 'undefined' && tuner && tuner.on); } catch (e) {} specAmp += ((on ? 1 : 0.12) - specAmp) * Math.min(1, dt * 2.5);
  const beat = Math.pow(0.5 + 0.5 * Math.cos(T * Math.PI * 2 * 1.95), 6), off = Math.pow(0.5 + 0.5 * Math.cos(T * Math.PI * 2 * 1.95 + Math.PI), 8), n = Math.min(64, SPEC.n);   /* 약 117 BPM: 쿵(낮음)·짝(중간) */
  for (let i = 0; i < n; i++) { const x = i / Math.max(1, n - 1), lo = Math.max(0, 1 - x * 3.2), mid = Math.exp(-Math.pow((x - 0.45) / 0.18, 2)), hi = Math.max(0, x * 1.6 - 0.6), nz = 0.5 + 0.5 * Math.sin(T * (3.1 + i * 0.73) + i * 1.9) * Math.sin(T * (1.7 + i * 0.41) + i * 0.7);
    const tgt = specAmp * Math.min(1, 0.10 + lo * (0.45 + 0.55 * beat) + mid * (0.25 + 0.35 * off + 0.25 * nz) + hi * (0.15 + 0.45 * nz * nz) + 0.12 * nz * (1 - x * 0.5));
    specV[i] += (tgt - specV[i]) * Math.min(1, dt * (tgt > specV[i] ? 22 : 5));
    if (specV[i] >= specPk[i]) { specPk[i] = specV[i]; specHold[i] = 0.45; } else if ((specHold[i] -= dt) < 0) specPk[i] = Math.max(specV[i], specPk[i] - dt * 0.32); } }   /* 피크 칸: 잠깐 머물렀다 천천히 내려옴 (Studio EQ) */   /* 빨리 오르고 천천히 내려옴 */
/* Atlas 스킨 그림 바탕 Analog·Hall·Jazz (형 2026-12-08 '해봤던 거 써야지'): Atlas와 같은 그림(bg/*.jpg, 원본 해상도)·같은 어둡게·가장자리 그늘 */
var motImg = {}, motTexGL = null;
function motTex(gl, k) { if (motTexGL !== gl) { motImg = {}; motTexGL = gl; } const m = motImg[k]; if (m) return m.ready ? m.tex : null;
  const o = motImg[k] = { ready: false, tex: null, img: new Image() }; o.img.onload = () => { if (gl.isContextLost()) return; const pa = gl.getParameter(gl.ACTIVE_TEXTURE), fy = gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL), pm = gl.getParameter(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL); gl.activeTexture(gl.TEXTURE6); const pb = gl.getParameter(gl.TEXTURE_BINDING_2D);
    o.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, o.tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, o.img); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, k.startsWith('earth') ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);   /* 지구는 경도가 한 바퀴 이어짐 */
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, fy); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, pm); gl.bindTexture(gl.TEXTURE_2D, pb); gl.activeTexture(pa); o.asp = o.img.naturalWidth / Math.max(1, o.img.naturalHeight); o.ready = true; }; o.img.src = k === 'mine' ? (myBgURL() || '') : './bg/' + k + '.jpg?v=1'; return null; }
/* Parade (형 2026-12-10 '배경 모션, 우리 아이덴티티'): 아리 손그림 LP·CD·테이프(3장씩 번갈아 = 손그림 떨림)가 줄지어 서고, 재생 중엔 박자 물결로 뜀. 가운데 형 로고(2줄판). 2D 캔버스에 그려 그림 바탕(uK 4, uIK 5)으로 올림 */
var PAR = null; function parTex(gl) { if (!PAR) { PAR = { cv: document.createElement('canvas'), im: {}, sp: {}, n: 0, tex: null, gl: null, last: 0, lay: '', it: [], pw: 0, t0: performance.now() }; const add = (k, src) => { const im = new Image(); im.onload = () => { PAR.n++; }; im.src = src; PAR.im[k] = im; }; const W2 = { '#FF5A6E': '#FFF4E6', '#E23D63': '#F1D2C2', '#FFB3A7': '#FFFFFF', '#FFF4E6': '#FF5A6E' };   /* 빨강·주황·분홍 바탕용: 코랄 → 크림 (그림이 바탕에 묻히지 않게) */
    for (const k of ['lp', 'cd', 'tape']) for (const i of [1, 2, 3]) fetch('./parade/' + k + '-' + i + '.svg?v=2').then((r) => r.text()).then((t) => { add(k + i, URL.createObjectURL(new Blob([t], { type: 'image/svg+xml' }))); add('w' + k + i, URL.createObjectURL(new Blob([t.replace(/#(FF5A6E|E23D63|FFB3A7|FFF4E6)/gi, (m) => W2[m.toUpperCase()] || m)], { type: 'image/svg+xml' }))); }).catch(() => {}); add('logo', './parade/logo.svg?v=1'); }
  if (PAR.n < 19) return null; if (PAR.gl !== gl) { PAR.gl = gl; PAR.tex = null; }
  const now = performance.now(); if (PAR.tex && now - PAR.last < 33) return PAR.tex; const dt = Math.min(0.1, (now - (PAR.last || now)) / 1000); PAR.last = now;
  const W = innerWidth, H = innerHeight, dp = Math.min(devicePixelRatio || 1, 2), g = Math.max(0.42, Math.min(1, Math.min(W, H) / 1080)), key = W + 'x' + H + 'x' + dp;
  if (key !== PAR.lay) { PAR.lay = key; const cv = PAR.cv; cv.width = Math.round(W * dp); cv.height = Math.round(H * dp); const ow = Math.round(150 * g * dp), oh = Math.round(225 * g * dp);
    for (const k in PAR.im) { if (k === 'logo') continue; const c = document.createElement('canvas'); c.width = ow; c.height = oh; c.getContext('2d').drawImage(PAR.im[k], 0, 0, ow, oh); PAR.sp[k] = c; }   /* 그림은 한 번만 픽셀로 바꿔 둠 */
    const it = PAR.it = [], CW = 152 * g, RH = 255 * g, LW = Math.min(520 * g, W * 0.62), LH = LW * 94 / 380, nr = Math.ceil(H / RH / 2) + 1, nc = Math.ceil(W / CW / 2) + 1; let id = 0;
    for (let r = -nr; r <= nr; r++) for (let c = -nc; c <= nc; c++) { const off = c * CW + ((r + 100) % 2 ? CW / 2 : 0), oy = r * RH + RH / 2; /* 형 2026-12-10 '빈 공간도 아리 그림으로 패턴처럼': 가운데 비우지 않음 (로고는 기기에 가려짐) */ const x = W / 2 + off, y = H / 2 + oy; if (x < -90 * g || x > W + 90 * g || y < -130 * g || y > H + 130 * g) continue; const ph = (Math.sin(id * 9301 + 49297) * 233280) % 1; it.push({ x, y, k: ['lp', 'cd', 'tape'][((c + 30) + (r + 30) * 2) % 3], ph: Math.abs(ph), c }); id++; }
    PAR.g = g; PAR.LW = LW; }
  PAR.pw += ((power ? 1 : 0) - PAR.pw) * Math.min(1, dt * 3);   /* 재생 중이면 뜀, 멈추면 서서히 섬 */
  let M = null; try { M = monoBg(); } catch (e) {} const mx = M ? Math.max(...M) : 0, B = !M ? [0.173, 0.408, 0.902] : mx < 0.2 ? M : M.map((v) => v / mx * 0.9); MOT_BG.parade = B;   /* 형 2026-12-10 '색상별로 바뀌어야': 바탕 = 고른 색 (안 고르면 파랑), 어두운 색은 그대로 */
  const hu = (() => { const [r, g2, b] = B, a = Math.max(r, g2, b), z = Math.min(r, g2, b); if (a - z < 0.25) return -1; const h = a === r ? ((g2 - b) / (a - z) + 6) % 6 : a === g2 ? (b - r) / (a - z) + 2 : (r - g2) / (a - z) + 4; return h * 60; })(), WM = hu >= 0 && (hu < 45 || hu > 300) ? 'w' : '';   /* 바탕이 빨강·주황·분홍 계열이면 크림 그림 */
  const t = (now - PAR.t0) / 1000, beat = t * 112 / 60, x2 = PAR.cv.getContext('2d'); x2.setTransform(1, 0, 0, 1, 0, 0); x2.fillStyle = bgCss(B); x2.fillRect(0, 0, PAR.cv.width, PAR.cv.height); x2.setTransform(dp, 0, 0, dp, 0, 0);
  const G = PAR.g, ow = 150 * G, oh = 225 * G;
  for (const o of PAR.it) { const f = Math.floor(t * 5 + o.ph * 3) % 3, p = beat - o.x / W * 1.5, ph = p - Math.floor(p), hop = Math.pow(Math.max(0, Math.sin(ph * Math.PI)), 3) * PAR.pw, sq = ph < 0.12 ? 1 - 0.06 * (1 - ph / 0.12) * PAR.pw : 1, rot = (Math.sin(t * 1.4 + o.ph * 6) * 2.5 + hop * (o.c % 2 ? 3 : -3)) * Math.PI / 180; /* 형 12/11 '움직임 줄여': 뜀 높이 절반, 눌림·기울기 절반, 손그림 떨림 8→5번/초 */
    x2.save(); x2.translate(o.x, o.y + oh * 0.42 - hop * 17 * G); x2.rotate(rot); x2.scale(1 / sq * 0.5 + 0.5, sq); x2.drawImage(PAR.sp[WM + o.k + (f + 1)], -ow / 2, -oh * 0.92, ow, oh); x2.restore(); }
  /* 가운데 로고 뺌 (형 2026-12-10) — 되살리려면 위 continue 줄과 여기 로고 그리기 되돌림(backups/listen.before-parade-fill-1210.js) */
  const pa = gl.getParameter(gl.ACTIVE_TEXTURE), fy = gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL), pm = gl.getParameter(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL); gl.activeTexture(gl.TEXTURE6); const pb = gl.getParameter(gl.TEXTURE_BINDING_2D);
  if (!PAR.tex) { PAR.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, PAR.tex); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); } else gl.bindTexture(gl.TEXTURE_2D, PAR.tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, PAR.cv);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, fy); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, pm); gl.bindTexture(gl.TEXTURE_2D, pb); gl.activeTexture(pa); return PAR.tex; }
/* 형 2026-12-10 '아리한테 시킨 거 2탄': 작은 평면 아이콘(LP·CD·TAPE + 가끔 AP)이 격자로 깔려 천천히 비스듬히 흐르고 몇 개씩 제자리에서 한 바퀴 — 바탕 = 고른 색, 아이콘 = 그 색의 밝은·더 밝은·어두운 톤, 라벨·글자 크림 (시안 design_versions/pattern) */
var PAT = null; function patTex(gl) { if (!PAT) { PAT = { cv: document.createElement('canvas'), src: {}, n: 0, sp: {}, ck: '', tex: null, gl: null, last: 0, t0: performance.now(), busy: false };
    for (const k of ['lp', 'cd', 'tape', 'ap']) for (const c of ['red', 'teal', 'navy']) fetch('./pattern/' + k + '-' + c + '.svg?v=1').then((r) => r.text()).then((t) => { PAT.src[k + '-' + c] = t; PAT.n++; }).catch(() => {}); }
  if (PAT.n < 12) return null; if (PAT.gl !== gl) { PAT.gl = gl; PAT.tex = null; }
  const now = performance.now(); if (PAT.tex && now - PAT.last < 33) return PAT.tex; PAT.last = now;
  let M = null; try { M = monoBg(); } catch (e) {} const mx = M ? Math.max(...M) : 0, B = !M ? [0.173, 0.408, 0.902] : mx < 0.2 ? M : M.map((v) => v / mx * 0.9); MOT_BG.grid = B;
  const W = innerWidth, H = innerHeight, dp = Math.min(devicePixelRatio || 1, 2), g = Math.max(0.42, Math.min(1, Math.min(W, H) / 1080)), cs = 128 * g, ic = 84 * g, px = Math.round(ic * dp);
  const ck = B.map((v) => v.toFixed(3)).join() + '|' + px;
  if (ck !== PAT.ck && !PAT.busy) { PAT.busy = true; const [r0, g0, b0] = B, mx2 = Math.max(r0, g0, b0), mn2 = Math.min(r0, g0, b0), l = (mx2 + mn2) / 2, d = mx2 - mn2; let h = 0, s = 0;
    if (d) { s = d / (1 - Math.abs(2 * l - 1)); h = mx2 === r0 ? ((g0 - b0) / d) % 6 : mx2 === g0 ? (b0 - r0) / d + 2 : (r0 - g0) / d + 4; h *= 60; if (h < 0) h += 360; }
    const hs = (hh, ss, ll) => 'hsl(' + hh.toFixed(1) + ',' + (Math.max(0, Math.min(1, ss)) * 100).toFixed(1) + '%,' + (Math.max(0, Math.min(1, ll)) * 100).toFixed(1) + '%)', up = (k) => (l < 0.55 ? l + k : l - k * 1.2), dk = l < 0.55;
    const V = { red: hs(h, s * 0.9, up(0.16)), teal: hs(h, s * 0.75, up(0.30)), navy: hs(h, s, dk ? Math.max(0.06, l - 0.12) : l - 0.48) };   /* 밝은 바탕이면 거꾸로 어둡게 */
    const MAP = { '#1E1418': hs(h, s * 0.6, dk ? Math.max(0.04, l - 0.2) : 0.14), '#3A2C2E': hs(h, s * 0.5, dk ? Math.max(0.1, l - 0.08) : 0.24), '#3A1A0E': bgCss(B), '#D9D4CC': hs(h, s * 0.25, dk ? 0.86 : l - 0.2), '#F3EFE8': '#F3E6CF', '#E8B84A': hs(h, s * 0.5, dk ? Math.min(0.92, l + 0.42) : 0.9) };
    const ent = Object.entries(PAT.src); let left = ent.length; const sp = {};
    for (const [key, txt] of ent) { const c = key.split('-')[1]; let t = txt.replace(/#(C8553D|5E9C8F|1F4E6B)/gi, V[c]); for (const [a, b] of Object.entries(MAP)) t = t.split(a).join(b).split(a.toLowerCase()).join(b);
      const im = new Image(); im.onload = im.onerror = () => { if (im.naturalWidth) { const cv = document.createElement('canvas'); cv.width = cv.height = px; cv.getContext('2d').drawImage(im, 0, 0, px, px); sp[key] = cv; } if (--left === 0) { PAT.sp = sp; PAT.ck = ck; PAT.busy = false; } }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(t); } }   /* 그림은 색이 바뀔 때만 한 번 픽셀로 */
  if (!PAT.ck) return PAT.tex || null;
  const cv = PAT.cv, cw = Math.round(W * dp), chh = Math.round(H * dp); if (cv.width !== cw || cv.height !== chh) { cv.width = cw; cv.height = chh; }
  const x2 = cv.getContext('2d'), t = (now - PAT.t0) / 1000; x2.setTransform(1, 0, 0, 1, 0, 0); x2.fillStyle = bgCss(B); x2.fillRect(0, 0, cw, chh); x2.setTransform(dp, 0, 0, dp, 0, 0);
  const hsh = (a, b, k) => { let q = (a * 374761393 + b * 668265263 + k * 2246822519) | 0; q = Math.imul(q ^ (q >>> 13), 1274126177); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; }, ez = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const ox = t * 0.42 * cs, oy = t * 0.21 * cs, i0 = Math.floor(-ox / cs) - 1, i1 = Math.ceil((W - ox) / cs) + 1, j0 = Math.floor(-oy / cs) - 1, j1 = Math.ceil((H - oy) / cs) + 1;   /* 1초에 가로 0.42칸·세로 0.21칸 */
  for (let J = j0; J <= j1; J++) for (let I = i0; I <= i1; I++) { const r = (k) => hsh(I, J, k), kind = r(1) < 0.06 ? 'ap' : ['lp', 'cd', 'tape'][Math.floor(r(7) * 3)], im = PAT.sp[kind + '-' + ['red', 'teal', 'navy'][Math.floor(r(2) * 3)]]; if (!im) continue;
    const x = I * cs + ox + cs / 2 + (J & 1 ? cs / 2 : 0), y = J * cs + oy + cs / 2; let a = (r(3) - 0.5) * 0.7, k = 1;
    if (r(4) < 0.35) { const dd = (((t - r(5) * 10) % 10) + 10) % 10; if (dd < 1.1) { const e = ez(dd / 1.1); a += (r(6) < 0.5 ? -1 : 1) * e * Math.PI * 2; k = 1 + 0.18 * Math.sin(e * Math.PI); } }   /* 열에 서너 개가 10초에 한 번 제자리에서 한 바퀴 */
    x2.save(); x2.translate(x, y); x2.rotate(a); x2.scale(k, k); x2.drawImage(im, -ic / 2, -ic / 2, ic, ic); x2.restore(); }
  const pa = gl.getParameter(gl.ACTIVE_TEXTURE), fy = gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL), pm = gl.getParameter(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL); gl.activeTexture(gl.TEXTURE6); const pb = gl.getParameter(gl.TEXTURE_BINDING_2D);
  if (!PAT.tex) { PAT.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, PAT.tex); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); } else gl.bindTexture(gl.TEXTURE_2D, PAT.tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, fy); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, pm); gl.bindTexture(gl.TEXTURE_2D, pb); gl.activeTexture(pa); return PAT.tex; }
/* 형 2026-12-10 '그래피티 넣어': 제미나이 그래피티 한 장을 색별 4층(주황·노랑 / 청록 / 분홍 / 흰색)으로 나눠 늘 그대로 두고,
   재생 중이면 박자마다 층별로 다르게 커졌다 가라앉고 붓질 방향으로 엇갈려 이동 (그림은 휘지 않음). 바탕 = 고른 색, 안 고르면 검정. 시안 design_versions/graffiti/layers.html */
var GRF = null; function grafTex(gl) { if (!GRF) { GRF = { cv: document.createElement('canvas'), L: null, tex: null, gl: null, last: 0, t0: performance.now(), pw: 0 };
    const im = new Image(); im.onload = () => { const w = im.naturalWidth, h = im.naturalHeight, c0 = document.createElement('canvas'); c0.width = w; c0.height = h; const x0 = c0.getContext('2d'); x0.drawImage(im, 0, 0); const src = x0.getImageData(0, 0, w, h).data, L = [];
      const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
      for (let k = 0; k < 4; k++) { const c = document.createElement('canvas'); c.width = w; c.height = h; const xc = c.getContext('2d'), o = xc.createImageData(w, h), d = o.data;
        for (let i = 0; i < src.length; i += 4) { const r = src[i] / 255, g = src[i + 1] / 255, b = src[i + 2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), dl = mx - mn, sat = mx ? dl / mx : 0; let H = 0; if (dl) { H = mx === r ? ((g - b) / dl + 6) % 6 : mx === g ? (b - r) / dl + 2 : (r - g) / dl + 4; H *= 60; }
          const ink = ss(0.16, 0.32, mx), wh = ss(0.35, 0.2, sat) * ss(0.55, 0.8, mx), col = ink * (1 - wh);
          const m = k === 3 ? wh : k === 0 ? col * ss(8, 18, H) * ss(85, 72, H) : k === 1 ? col * ss(140, 160, H) * ss(235, 220, H) : col * Math.max(ss(250, 270, H), ss(18, 8, H));
          d[i] = src[i]; d[i + 1] = src[i + 1]; d[i + 2] = src[i + 2]; d[i + 3] = Math.round(m * 255); }
        xc.putImageData(o, 0, 0); L.push(c); }
      GRF.L = L; GRF.asp = w / h; }; im.src = './graffiti/wall.jpg?v=1'; }
  if (!GRF.L) return null; if (GRF.gl !== gl) { GRF.gl = gl; GRF.tex = null; }
  const now = performance.now(); if (GRF.tex && now - GRF.last < 33) return GRF.tex; const dt = Math.min(0.1, (now - (GRF.last || now)) / 1000); GRF.last = now;
  GRF.pw += ((power ? 1 : 0) - GRF.pw) * Math.min(1, dt * 3);   /* 재생 중이면 뜀, 멈추면 서서히 가라앉음 */
  let M = null; try { M = monoBg(); } catch (e) {} const B = M || [0.04, 0.03, 0.05]; MOT_BG.graf = B;
  const W = innerWidth, H = innerHeight, dp = Math.min(devicePixelRatio || 1, 2), cv = GRF.cv, cw = Math.round(W * dp), chh = Math.round(H * dp); if (cv.width !== cw || cv.height !== chh) { cv.width = cw; cv.height = chh; }
  const x2 = cv.getContext('2d'); x2.setTransform(1, 0, 0, 1, 0, 0); x2.fillStyle = bgCss(B); x2.fillRect(0, 0, cw, chh); x2.setTransform(dp, 0, 0, dp, 0, 0);
  const t = (now - GRF.t0) / 1000, bt = t * 112 / 60, kick = (b, ev, off) => { const x = ((b - off) % ev + ev) % ev; return Math.exp(-x * 5.5); }, P = GRF.pw;
  const hit = [kick(bt, 2, 0), kick(bt, 2, 1), kick(bt, 1, 0) * 0.6 + kick(bt, 4, 3) * 0.5, kick(bt, 0.5, 0) * 0.5], DEP = [0.3, 0.55, 0.8, 1.0];   /* 뒤=1·3박, 청록=2·4박, 분홍=매 박+4박, 흰색=반 박 */
  const Dw = Math.max(W, H * GRF.asp) / 0.94, Dh = Dw / GRF.asp;   /* 화면을 덮는 크기 */
  for (let i = 0; i < 4; i++) { const k = DEP[i], sw = Math.sin(t * 0.35 * (1 + i * 0.18) + i * 1.7), sw2 = Math.cos(t * 0.27 * (1 + i * 0.13) + i), hk = hit[i] * P, sg = i % 2 ? -1 : 1;
    const s = 1.07 + 0.02 * k * sw + 0.055 * k * hk, ox = (0.022 * k * sw2 + 0.012 * k * hk * sg) * 0.894 * Dw, oy = (-(0.022 * k * sw2 + 0.012 * k * hk * sg) * 0.447 + 0.006 * k * sw) * Dh;
    x2.drawImage(GRF.L[i], W / 2 - s * Dw / 2 + ox, H / 2 - s * Dh / 2 + oy, s * Dw, s * Dh); }
  const pa = gl.getParameter(gl.ACTIVE_TEXTURE), fy = gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL), pm = gl.getParameter(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL); gl.activeTexture(gl.TEXTURE6); const pb = gl.getParameter(gl.TEXTURE_BINDING_2D);
  if (!GRF.tex) { GRF.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, GRF.tex); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); } else gl.bindTexture(gl.TEXTURE_2D, GRF.tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, fy); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, pm); gl.bindTexture(gl.TEXTURE_2D, pb); gl.activeTexture(pa); return GRF.tex; }
/* 형 2026-12-10 '이걸로 일단 넣어줘': 유리 블록 (blocks-bg.js) — 따로 그린 판을 그림으로 받아 씀. 재생 중이면 박자대로, 멈추면 느리게 */
var BLK = null; function blkTex(gl) { if (!BLK) { BLK = { m: null, tex: null, gl: null, last: 0, t0: performance.now(), bt: 0, pw: 0 }; import('./blocks-bg.js?v=6').then((mod) => { BLK.m = mod.makeBlocks(); }).catch(() => {}); }
  if (!BLK.m) return null; if (BLK.gl !== gl) { BLK.gl = gl; BLK.tex = null; }
  const now = performance.now(); if (BLK.tex && now - BLK.last < 33) return BLK.tex; const dt = Math.min(0.1, (now - (BLK.last || now)) / 1000); BLK.last = now;
  BLK.pw += ((power ? 1 : 0) - BLK.pw) * Math.min(1, dt * 3); BLK.bt += dt * 112 / 60 * (0.3 + 0.7 * BLK.pw);
  let M = null; try { M = monoBg(); } catch (e) {} const B = M && Math.max(...M) > 0.08 ? M : [0.173, 0.408, 0.902]; MOT_BG.blk = B;   /* 안 고르면 파랑 */
  const dp = Math.min(devicePixelRatio || 1, 1.5); let H0 = null; try { H0 = window.__homeOf && window.__homeOf(); } catch (e) {} /* 기기 첫 화면 각도 [x, y, 크기, 내려다봄, 돎] — 돌려도 바닥은 첫 각도 그대로 */ BLK.m.render((now - BLK.t0) / 1000, BLK.bt, B, Math.round(innerWidth * dp), Math.round(innerHeight * dp), H0 ? H0[4] : null, H0 ? H0[3] : null);
  const pa = gl.getParameter(gl.ACTIVE_TEXTURE), fy = gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL), pm = gl.getParameter(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL); gl.activeTexture(gl.TEXTURE6); const pb = gl.getParameter(gl.TEXTURE_BINDING_2D);
  if (!BLK.tex) { BLK.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, BLK.tex); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); } else gl.bindTexture(gl.TEXTURE_2D, BLK.tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, BLK.m.cv);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, fy); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, pm); gl.bindTexture(gl.TEXTURE_2D, pb); gl.activeTexture(pa); return BLK.tex; }
/* 지구 배경의 해 방향 (지구 고정 좌표, 지금 시각 UTC 기준): 적위 근사 + 균시차 무시 — 낮밤 경계가 실제와 거의 같음 */
function earthSun() { const d = new Date(), doy = (Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 0)) / 864e5, hr = d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600;
  const dec = -23.44 * Math.PI / 180 * Math.cos(2 * Math.PI * (doy + 10) / 365), lon = (12 - hr) * 15 * Math.PI / 180; return [Math.cos(dec) * Math.sin(lon), Math.sin(dec), Math.cos(dec) * Math.cos(lon)]; }
/* 내 사진 바탕 (형 2026-12-09): 이 기기에만 저장(긴 변 2560px JPEG), 화면을 꽉 채우고 가운데 기준으로 잘림 — 가로·세로 화면 모두 같은 사진 */
const myBgURL = () => { try { return localStorage.getItem('apMyBg'); } catch (e) { return null; } };
function pickMyBg(done) { const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.style.display = 'none'; document.body.appendChild(inp);
  inp.onchange = () => { const f = inp.files && inp.files[0]; inp.remove(); if (!f) return; const u = URL.createObjectURL(f), im = new Image(); im.onload = () => { const M = 2560, sc = Math.min(1, M / Math.max(im.naturalWidth, im.naturalHeight)), cv = document.createElement('canvas'); cv.width = Math.round(im.naturalWidth * sc); cv.height = Math.round(im.naturalHeight * sc); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); URL.revokeObjectURL(u);
    let d = cv.toDataURL('image/jpeg', 0.86), ok = false; for (const q of [0.86, 0.72, 0.6]) { d = cv.toDataURL('image/jpeg', q); try { localStorage.setItem('apMyBg', d); ok = true; break; } catch (e) {} }
    if (!ok) { alert((window.__t || ((x) => x))('This photo is too large to save. Please choose a smaller one.')); return; } try { delete motImg.mine; } catch (e) {} done && done(); }; im.onerror = () => URL.revokeObjectURL(u); im.src = u; };
  inp.click(); }
/* Ring·Dot EQ 점 색 (형 2026-12-09 '제품 색상에 연계'): 한 색 모드면 그 색, LP 4면 몸체 색, 그 밖(검정·기본 기기)은 무지갯빛 그대로 */
const CP_HEX = { red: '#d60f1c', orange: '#ff5a10', green: '#12803c', blue: '#1568dc' };
function dotTint() { try { const bodyOwn = !monoK || monoOv.has(bodyK());   /* 한 색 모드 위에서 몸체 색을 따로 고르면 그 몸체 색 (형 2026-12-09 '색상 바꾸니 이전 색') */ if (!(deck === 'lp' && model === 'compact')) return null;   /* 형 2026-12-09: LP 4만 기기 색, 나머지 기기는 기본 무지개 */ if (bodyOwn) return CP_HEX[cpFin] || null; if (monoK && monoK !== 'black') return MONO_HEX[monoK]; } catch (e) {} return null; }
function motionBg(gl) {
  if (!motProg) { const mk = (t, src) => { const x = gl.createShader(t); gl.shaderSource(x, src); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
    const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 v=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(v*2.0-1.0,0.0,1.0);}'));
    gl.attachShader(p, mk(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float; uniform vec2 uR; uniform vec2 uO; uniform float uT; uniform float uD; uniform int uK; uniform vec3 uTop; uniform vec3 uBot; uniform vec3 uTint; uniform float uTW; uniform vec3 uTB; uniform float uN; uniform vec4 uM; uniform vec2 uML; uniform float uB[64]; uniform float uP[64]; uniform int uBN; uniform vec3 uC0; uniform vec3 uC1; uniform float uBW; uniform float uG; uniform sampler2D uI; uniform float uIA; uniform int uIK; uniform float uIX; uniform sampler2D uJ; uniform vec3 uSun; uniform vec2 uV; out vec4 o;
float sgN(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)); }
float smN(float a, float b, float k) { float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }   /* 이음매를 둥글게 */
float elN(vec2 p, vec2 c, vec2 r, float an) { p -= c; float cs = cos(an), sn = sin(an); p = mat2(cs, -sn, sn, cs) * p; return (length(p / r) - 1.0) * min(r.x, r.y); }   /* 음표 그리기용 (형 2026-12-09) */
float h(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
float ln(vec2 p) { vec2 i = floor(p), f = fract(p); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }   /* 각진 노이즈 (번개 조각용) */
float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * vn(p); p = p * 2.03 + 17.1; a *= 0.5; } return v; }
float sdStar5(vec2 p, float r, float rf) { const vec2 k1 = vec2(0.809016994375, -0.587785252292); const vec2 k2 = vec2(-k1.x, k1.y); p.x = abs(p.x); p -= 2.0 * max(dot(k1, p), 0.0) * k1; p -= 2.0 * max(dot(k2, p), 0.0) * k2; p.x = abs(p.x); p.y -= r; vec2 ba = rf * vec2(-k1.y, k1.x) - vec2(0, 1); float hh = clamp(dot(p, ba) / dot(ba, ba), 0.0, r); return length(p - ba * hh) * sign(p.y * ba.x - p.x * ba.y); }
void main() { vec2 fc = gl_FragCoord.xy - uO; vec2 W = uR / uD, px = vec2(fc.x, uR.y - fc.y) / uD; float t = uT; vec3 c;   /* px = CSS 픽셀, 위가 0 (Atlas 캔버스와 같은 좌표) */
  if (uK == 0) { /* Lights: 검은 바탕, 빛망울이 위에서 천천히 내려오며 은은하게 깜빡 — 세 겹(먼 작은 빛·중간·가까운 큰 흐린 빛) */
    c = vec3(0.0); int N = int(clamp(W.x * W.y / 15000.0, 40.0, 120.0));
    for (int i = 0; i < 120; i++) { if (i >= N) break; float f = float(i) + 0.5, r = h(f * 1.31), L = r < 0.62 ? 0.0 : r < 0.92 ? 1.0 : 2.0;
      float sz = L == 0.0 ? mix(1.6, 3.8, h(f + 2.2)) : L == 1.0 ? mix(4.0, 8.0, h(f + 2.2)) : mix(18.0, 42.0, h(f + 2.2)), R = sz * (L == 2.0 ? 1.0 : 2.6);
      float a = L == 0.0 ? mix(0.5, 0.9, h(f + 3.3)) : L == 1.0 ? mix(0.32, 0.6, h(f + 3.3)) : mix(0.1, 0.2, h(f + 3.3)), vy = L == 0.0 ? mix(5.0, 11.0, h(f + 4.4)) : L == 1.0 ? mix(9.0, 18.0, h(f + 4.4)) : mix(14.0, 26.0, h(f + 4.4));
      float sw = mix(6.0, 22.0, h(f + 5.5)), sp = mix(0.15, 0.45, h(f + 6.6)), ph = h(f + 7.7) * 6.28, tw = mix(0.4, 1.2, h(f + 8.8)), span = W.y + R * 2.0 + 60.0;
      vec2 q = vec2(h(f + 9.9) * W.x + sin(t * sp + ph) * sw, mod(h(f + 1.7) * span + vy * t, span) - R - 30.0); float d = length(px - q) / R; if (d >= 1.0) continue;
      a *= 0.75 + 0.25 * sin(t * tw + ph); float k = L == 2.0 ? (d < 0.7 ? mix(1.0, 0.6, d / 0.7) : mix(0.6, 0.0, (d - 0.7) / 0.3)) : (d < 0.38 ? mix(1.0, 0.85, d / 0.38) : mix(0.85, 0.0, (d - 0.38) / 0.62));
      int ci = int(h(f + 11.1) * 6.0); vec3 col = ci == 0 ? vec3(255, 196, 110) : ci == 1 ? vec3(255, 214, 150) : ci == 2 ? vec3(120, 200, 210) : ci == 3 ? vec3(110, 150, 230) : ci == 4 ? vec3(150, 210, 140) : vec3(235, 140, 100);
      c = mix(c, col / 255.0, a * k); }
  } else if (uK == 1) { /* Sky: 하늘색(시간별) + 밤엔 별·유성 */
    c = mix(uTop, uBot, pow(smoothstep(0.30, 1.0, px.y / W.y), 1.3)); /* 위쪽 40%는 윗색 그대로, 아래로 갈수록 아랫색 — 노을 주황이 위까지 올라오지 않게 (형 2026-12-08) */
    if (uN > 0.02) { vec2 g = px / 14.0, id = floor(g); float r0 = h2(id), yk = 1.0 - smoothstep(0.55, 0.9, px.y / W.y);
      if (r0 > 0.90) { vec2 off = vec2(h2(id + 3.1), h2(id + 7.7)) * 0.7 + 0.15; float big = step(0.9, h2(id + 5.3)), rad = mix(mix(0.5, 1.2, h2(id + 6.1)), mix(1.2, 2.0, h2(id + 6.1)), big) / 14.0, d = length(fract(g) - off);
        float a = mix(mix(0.4, 0.85, h2(id + 8.2)), mix(0.75, 1.0, h2(id + 8.2)), big) * uN * yk * (0.6 + 0.4 * sin(t * mix(0.8, 2.6, h2(id + 9.3)) + r0 * 60.0));
        vec3 sc = h2(id + 4.4) < 0.18 ? vec3(0.80, 0.86, 1.0) : h2(id + 4.4) < 0.26 ? vec3(1.0, 0.91, 0.80) : vec3(1.0); c = mix(c, sc, clamp(a * smoothstep(rad, rad * 0.4, d) + big * a * 0.22 * smoothstep(rad * 5.0, 0.0, d), 0.0, 1.0)); } }
    if (uML.x > 0.0) { vec2 hd = uM.xy, dir = normalize(uM.zw), pq = px - hd; float u = clamp(dot(pq, -dir), 0.0, uML.x), dl = length(pq + dir * u), fa = uML.y; float a = (1.0 - u / uML.x) * 0.95 * fa * smoothstep(1.2, 0.2, dl); c = mix(c, vec3(1.0), clamp(a, 0.0, 1.0)); c += vec3(0.8 * fa * smoothstep(6.0, 0.0, length(pq)) * 0.5); }
  } else if (uK == 12) { /* Ocean (형 2026-12-09): 밤바다 — 물결(여러 방향 사인파 합)의 기울기로 달빛·하늘을 비춤, 멀수록 잔잔하게 */
    float hy = -1.0; vec3 mo = normalize(vec3(0.0, 1.0, 0.30));   /* 수평선은 맨 위(13%), 달은 화면 위 밖 높이 → 달빛 반짝임이 기기 아래·옆 가까운 물에 깔림 */ vec2 sp = (px - W * 0.5) / W.y; vec3 d = normalize(vec3(sp.x * 0.9, -1.0, -sp.y * 0.9 + 0.3));   /* 위에서 내려다본 물: 수평선 없이 화면 전체가 물이라 기기에 가려도 사방에 물결이 보임 */
    vec3 skyT = vec3(0.010, 0.018, 0.045), skyH = vec3(0.060, 0.090, 0.160);
    if (px.y < hy) { float k = clamp((hy - px.y) / hy, 0.0, 1.0); c = mix(skyH, skyT, pow(k, 0.6)); float md = dot(d, mo); c += vec3(0.85, 0.88, 0.95) * smoothstep(0.99955, 0.9997, md) + vec3(0.25, 0.30, 0.42) * pow(max(md, 0.0), 300.0) * 0.6 + vec3(0.10, 0.13, 0.22) * pow(max(md, 0.0), 12.0) * 0.5;   /* 달 + 달무리 */
      vec2 sg = px / W.y * 80.0, sid = floor(sg); float sr = h2(sid); if (sr > 0.94) c += vec3(0.8, 0.85, 1.0) * smoothstep(0.08, 0.0, length(fract(sg) - 0.5 - (vec2(h2(sid + 1.3), h2(sid + 4.1)) - 0.5) * 0.6)) * (0.5 + 0.5 * sin(t * (0.5 + 2.0 * sr) + sr * 60.0)) * k; }   /* 별 */
    else { float tt = 1.6 / max(-d.y + 0.0001, 0.0001); vec2 P = vec2(d.x, d.z) * tt * 16.0; float fd = smoothstep(60.0, 6.0, tt); vec2 g = vec2(0.0);
      for (int i = 0; i < 7; i++) { float fi = float(i), an = fi * 2.39 + 0.4, fr = 0.55 * pow(1.38, fi), am = 0.32 / pow(1.55, fi); vec2 dr = vec2(cos(an), sin(an)); float ph = dot(P, dr) * fr + t * sqrt(9.8 * fr) * 0.55 + fi * 1.7; g += dr * fr * am * cos(ph) * (fi < 3.0 ? 1.0 : fd); }   /* 물결 기울기 */
      vec3 n = normalize(vec3(-g.x, 1.0, -g.y)); vec3 r = reflect(d, n); r.y = abs(r.y); float fre = 0.02 + 0.98 * pow(1.0 - max(dot(-d, n), 0.0), 5.0);
      vec3 sk = mix(skyH, skyT, pow(clamp(r.y * 2.2, 0.0, 1.0), 0.6)); float rm = max(dot(r, mo), 0.0); sk += vec3(0.9, 0.92, 1.0) * pow(rm, 400.0) * 4.5 + vec3(0.30, 0.36, 0.5) * pow(rm, 60.0) * 0.8;   /* 물에 비친 달빛 길 */
      vec3 deep = vec3(0.012, 0.035, 0.085) * (0.45 + 1.6 * max(dot(n, mo), 0.0) * max(dot(n, mo), 0.0) * max(dot(n, mo), 0.0) * max(dot(n, mo), 0.0)); c = deep + sk * max(fre, 0.22);   /* 위에서 보면 반사가 약하니 물빛(남색)을 비탈 따라 밝히고 달빛 반짝임은 세게 */ c = mix(c, skyH * 0.9, smoothstep(12.0, 70.0, tt));   /* 멀리는 수평선 색으로 */
      c += vec3(0.5, 0.55, 0.7) * smoothstep(0.62, 0.9, length(g) * 0.55) * fd * 0.10; c += vec3(0.05, 0.08, 0.15) * pow(max(dot(n, normalize(vec3(0.0, 0.3, 1.0))), 0.0), 5.0) * (1.0 - fd * 0.3); c += vec3(0.6, 0.65, 0.8) * pow(rm, 220.0) * 0.5 * (1.0 - fd * 0.5); }   /* 가까운 물결도 달 쪽 비탈이 은은하게 */   /* 물결 꼭대기 흰 기운 살짝 */
  } else if (uK == 11) { /* Earth (형 2026-12-09): NASA Blue Marble(낮)·Black Marble(밤), 해 위치 = 지금 시각, 가운데 경도 = 이 기기 시간대 */
    float R = max(W.x, W.y) * 0.62; vec2 ctr = vec2(W.x * 0.5, W.y * 0.17 + R)   /* 지평선을 화면 위쪽(17%)에: 기기 뒤로 지구가 꽉 차고 위로 둥근 테두리·대기 빛이 보이게 */, q = (px - ctr) / R; float r2 = dot(q, q);
    c = vec3(0.0); vec2 sg = px / max(W.x, W.y) * 90.0, sid = floor(sg); float sr = h2(sid); if (sr > 0.93) { vec2 so = vec2(h2(sid + 3.1), h2(sid + 7.7)) * 0.6 + 0.2; c += vec3(0.85, 0.9, 1.0) * smoothstep(0.08, 0.0, length(fract(sg) - so)) * (0.5 + 0.5 * sin(t * (0.6 + 2.0 * h2(sid + 9.3)) + sr * 70.0)) * (sr - 0.93) * 12.0; }   /* 별 */
    float la = uV.x, lo = uV.y; mat3 Rx = mat3(1.0, 0.0, 0.0, 0.0, cos(-la), sin(-la), 0.0, -sin(-la), cos(-la)), Ry = mat3(cos(lo), 0.0, -sin(lo), 0.0, 1.0, 0.0, sin(lo), 0.0, cos(lo)); mat3 M = Ry * Rx; vec3 sunV = transpose(M) * uSun;
    if (r2 < 1.0) { vec3 n = vec3(q.x, -q.y, sqrt(1.0 - r2)), e = M * n; float lon = atan(e.x, e.z), lat = asin(clamp(e.y, -1.0, 1.0)); vec2 uv = vec2(lon / 6.2831853 + 0.5, 0.5 - lat / 3.1415927), uv2 = vec2(fract(uv.x + 0.5) - 0.5, uv.y);
      vec2 gx = dFdx(uv), gy = dFdy(uv), gx2 = dFdx(uv2), gy2 = dFdy(uv2); if (abs(gx2.x) + abs(gy2.x) < abs(gx.x) + abs(gy.x)) { gx = gx2; gy = gy2; }   /* 경도 이음매에 줄 안 생기게 */
      vec3 dc = textureGrad(uI, uv, gx, gy).rgb, nc = textureGrad(uJ, uv, gx, gy).rgb; float d = dot(e, uSun), dl = smoothstep(-0.12, 0.10, d);
      vec3 day = dc * (0.18 + 0.95 * max(d, 0.0)); vec3 hv = normalize(sunV + vec3(0.0, 0.0, 1.0)); float wat = smoothstep(0.10, 0.02, dc.g - dc.b * 0.6) * step(dc.r, 0.2); day += vec3(1.0, 0.95, 0.85) * pow(max(dot(n, hv), 0.0), 60.0) * 0.35 * wat * dl;   /* 바다 햇빛 반짝 */
      vec3 ngt = nc * vec3(1.15, 1.0, 0.85) * 1.25 + vec3(0.005, 0.008, 0.02);
      c = mix(ngt, day, dl); float fr = pow(1.0 - n.z, 3.0); c += vec3(0.30, 0.55, 1.0) * fr * (0.15 + 0.85 * smoothstep(-0.2, 0.4, d)) * 0.9;   /* 가장자리 대기 */
      c *= smoothstep(1.0, 0.996, r2); }
    float rr = sqrt(r2); if (rr > 0.985) { vec2 dir = normalize(q); float sl = max(dot(vec3(dir.x, -dir.y, 0.0), sunV), 0.0); c += vec3(0.25, 0.5, 1.0) * exp(-max(rr - 1.0, 0.0) * 28.0) * smoothstep(0.985, 1.0, rr) * (0.25 + 0.9 * sl); }   /* 지구 둘레 푸른 빛 */
  } else if (uK == 4) { /* 그림 바탕: 화면을 꽉 채우게(cover), Atlas처럼 어둡게 + 가장자리 그늘 */
    float sa = W.x / W.y; vec2 tu = px / W; if (sa > uIA) { float vy = uIA / sa; tu.y = (uIK == 3 ? 0.5 * (1.0 - vy) : 0.0) + tu.y * vy; /* 내 사진은 위아래도 가운데 맞춤 */ } else { float vis = sa / uIA; tu.x = uIX * (1.0 - vis) + tu.x * vis; }
    c = texture(uI, tu).rgb; vec2 e = (px / W - vec2(0.5, 0.45)) / vec2(0.75, 0.70); float r = length(e);
    if (uIK == 1) { c *= 0.62; c *= 1.0 - mix(0.0, 0.45, smoothstep(0.45, 0.8, r)) - mix(0.0, 0.30, smoothstep(0.8, 1.0, r)); }   /* Hall: 한 톤 어둡게 */
    else if (uIK == 2) { vec2 a = (px / W - vec2(0.5, -0.06)) / vec2(0.26, 0.62), b = (px / W - vec2(0.5, 0.38)) / vec2(0.60, 0.45); c += vec3(1.0, 0.84, 0.59) * 0.30 * (1.0 - smoothstep(0.0, 1.0, length(a))) + vec3(1.0, 0.70, 0.40) * 0.10 * (1.0 - smoothstep(0.0, 1.0, length(b))); vec2 e2 = (px / W - vec2(0.5, 0.45)) / vec2(0.80, 0.75); c *= 1.0 - mix(0.0, 0.35, smoothstep(0.55, 0.85, length(e2))) - mix(0.0, 0.25, smoothstep(0.85, 1.0, length(e2))); }   /* Jazz: 위에서 따뜻한 조명 */
    else if (uIK == 5) { }   /* Parade: 그린 그대로 */
    else if (uIK == 3) { c *= 0.80; c *= 1.0 - mix(0.0, 0.30, smoothstep(0.5, 0.85, r)) - mix(0.0, 0.25, smoothstep(0.85, 1.05, r)); }   /* 내 사진: 기기가 떠 보이게 살짝 어둡게 + 가장자리 그늘 */
    else { c *= 1.0 - mix(0.0, 0.42, smoothstep(0.45, 0.8, r)) - mix(0.0, 0.30, smoothstep(0.8, 1.0, r)); }   /* Analog */
  } else if (uK == 3) { /* 스펙트럼: 가운데 정렬 막대, 둥근 윗면, 빛 번짐, 아래 광택 바닥에 흐린 반사 */
    float pad = W.x * 0.08, slot = (W.x - pad * 2.0) / float(uBN), bw = slot * uBW, rad = bw * 0.5, base = W.y * 0.70, mh = W.y * 0.42;
    c = mix(vec3(0.020, 0.020, 0.040), vec3(0.045, 0.040, 0.075), px.y / W.y); if (px.y > base) c = mix(vec3(0.035, 0.032, 0.060), vec3(0.012, 0.012, 0.022), (px.y - base) / (W.y - base)); c += vec3(0.10, 0.08, 0.16) * exp(-abs(px.y - base) * 0.35);
    bool rf = px.y > base; float yy = rf ? base - (px.y - base) : px.y, fd = rf ? 0.22 * max(0.0, 1.0 - (px.y - base) / (mh * 0.55)) : 1.0;
    float k0 = floor((px.x - pad) / slot); vec3 add = vec3(0.0); float cov = 0.0; vec3 ccov = vec3(0.0);
    for (int j = -1; j <= 1; j++) { float k = k0 + float(j); if (k < 0.0 || k >= float(uBN)) continue; int ki = int(k); float hgt = max(uB[ki], 0.015) * mh, cx = pad + (k + 0.5) * slot;
      vec3 col = mix(uC0, uC1, k / max(1.0, float(uBN) - 1.0)); vec2 q = vec2(abs(px.x - cx), yy); float top = base - hgt + rad;
      float d = q.y < top ? length(vec2(max(q.x, 0.0), top - q.y)) - rad : (q.y <= base ? q.x - rad : length(vec2(max(q.x - rad, 0.0), q.y - base)));
      float a = clamp(0.5 - d, 0.0, 1.0); if (a > cov) { cov = a; ccov = col * (0.8 + 0.35 * (1.0 - (base - q.y) / max(hgt, 1.0))); }
      add += col * exp(-max(d, 0.0) / (2.5 + 4.0 * uG)) * 0.16 * uG; }
    c = mix(c + add * fd, ccov, cov * (rf ? fd : 1.0));
  } else if (uK == 5) { /* Bokeh (형 샘플 1, 2026-12-09): 세 겹 컬러 빛망울이 비스듬히 흘러가고 박자에 통통 튐 */
    c = vec3(0.0); int N = int(clamp(W.x * W.y / 11000.0, 60.0, 140.0)); float drift = sin(t * 0.07) * 0.6, bt = pow(0.5 + 0.5 * cos(t * 6.28318 * 1.95), 6.0), bt2 = pow(0.5 + 0.5 * cos(t * 6.28318 * 1.95 + 3.14159), 8.0);   /* 약 117 BPM 쿵·짝: 빛망울이 박자에 통통 튐 */   /* 흐르는 방향이 천천히 바뀜 */
    for (int i = 0; i < 140; i++) { if (i >= N) break; float f = float(i) + 0.5, r = h(f * 1.31), L = r < 0.42 ? 0.0 : r < 0.86 ? 1.0 : 2.0;
      float R = L == 0.0 ? mix(4.0, 10.0, h(f + 2.2)) : L == 1.0 ? mix(14.0, 34.0, h(f + 2.2)) : mix(60.0, 140.0, h(f + 2.2));
      float a = L == 0.0 ? mix(0.7, 1.0, h(f + 3.3)) : L == 1.0 ? mix(0.65, 0.95, h(f + 3.3)) : mix(0.45, 0.7, h(f + 3.3));
      float sp = (L == 0.0 ? mix(18.0, 40.0, h(f + 4.4)) : L == 1.0 ? mix(45.0, 90.0, h(f + 4.4)) : mix(110.0, 210.0, h(f + 4.4)));
      vec2 v = normalize(vec2(-0.55 + drift, 1.0)) * sp, span = W + 2.0 * R + 80.0, base = vec2(h(f + 9.9), h(f + 1.7)) * span;
      float pop = L == 2.0 ? 1.0 + 0.10 * bt : 1.0 + (h(f + 12.3) < 0.5 ? 0.45 * bt : 0.45 * bt2); R *= pop;
      vec2 q = mod(base + v * t + vec2(sin(t * mix(0.3, 0.9, h(f + 6.6)) + f) * 18.0, 0.0), span) - R - 40.0; float d = length(px - q) / R; if (d >= 1.0) continue;
      float tw = mix(0.8, 2.4, h(f + 8.8)); a *= (0.6 + 0.4 * sin(t * tw + f * 3.7)) * (0.75 + 0.5 * pop - 0.25);
      float k = L == 2.0 ? 1.0 - smoothstep(0.55, 1.0, d) : (d < 0.35 ? 1.0 : 1.0 - smoothstep(0.35, 1.0, d));
      int ci = int(h(f + 11.1) * 6.0); vec3 col = ci == 0 ? vec3(255, 70, 60) : ci == 1 ? vec3(40, 230, 140) : ci == 2 ? vec3(50, 110, 255) : ci == 3 ? vec3(255, 170, 40) : ci == 4 ? vec3(230, 60, 200) : vec3(90, 210, 255);
      c += col / 255.0 * a * k * (L == 2.0 ? 0.75 : 1.0); }
    c = 1.0 - exp(-c * 1.7);   /* 빛이 겹쳐도 하얗게 타지 않게 */
    vec3 bb = uTW > 0.5 ? uTB * (1.0 - 0.35 * length(px / W - 0.5)) : vec3(0.0); c = 1.0 - (1.0 - bb) * (1.0 - c);   /* 형 12/11 '바탕색 따라': 고른 색의 아주 어두운 바탕, 빛망울은 그 위에 그대로 */
  } else if (uK == 6) { /* Burst (형 샘플 4): 파스텔 바탕, 가운데서 컬러 구슬·가는 선이 사방으로 터져 나옴 */
    vec2 p = px - W * vec2(0.5, 0.42); float r = length(p), an = atan(p.y, p.x), MR = length(W) * 0.62, bt = pow(0.5 + 0.5 * cos(t * 6.28318 * 1.95), 6.0);
    vec2 bq = px / vec2(380.0) + vec2(t * 0.04, -t * 0.03); float b1 = fbm(bq), b2 = fbm(bq * 0.7 + 5.0);
    c = mix(vec3(0.93, 0.96, 0.82), vec3(0.99, 0.86, 0.78), smoothstep(0.35, 0.7, b1)); c = mix(c, vec3(0.86, 0.85, 0.98), smoothstep(0.45, 0.75, b2) * 0.8);
    c = mix(c, vec3(0.98, 1.0, 0.75), exp(-r / (MR * 0.12)) * (0.5 + 0.4 * bt));
    for (int L = 0; L < 3; L++) { float fl = float(L), NS = 60.0 + fl * 45.0, sec = floor((an / 6.28318 + 0.5) * NS);
      for (int j = -1; j <= 1; j++) { float sid = mod(sec + float(j) + NS, NS); vec2 key = vec2(sid, fl * 13.0 + 40.0);
        float aC = (sid + 0.5) / NS * 6.28318 - 3.14159 + (h2(key + 1.3) - 0.5) * 6.28318 / NS * 0.8;
        float z = fract(h2(key + 2.7) + t * (0.09 + 0.04 * fl) * (0.7 + 0.6 * h2(key + 4.1))), R = pow(z, 1.8) * MR;
        float da = an - aC; da = da - 6.28318 * floor((da + 3.14159) / 6.28318); float along = r * cos(da), perp = abs(r * sin(da));
        float ci = h2(key + 6.6); vec3 col = ci < 0.16 ? vec3(1.0, 0.45, 0.05) : ci < 0.32 ? vec3(0.40, 0.15, 0.85) : ci < 0.48 ? vec3(0.25, 0.55, 1.0) : ci < 0.64 ? vec3(1.0, 0.45, 0.65) : ci < 0.80 ? vec3(0.50, 0.90, 0.40) : ci < 0.90 ? vec3(0.55, 0.85, 0.95) : vec3(0.95, 0.60, 0.95);
        float len = 4.0 + 70.0 * z, wd = 0.35 + 0.7 * z, R2 = R - (20.0 + 60.0 * z); float k = smoothstep(R2 - len, R2, along) * step(along, R2) * smoothstep(wd + 0.8, 0.0, perp) * smoothstep(0.02, 0.15, z);
        c = mix(c, col, k * 0.55);   /* 가는 선은 구슬 뒤로 떨어져서 (샘플처럼) */
        if (h2(key + 8.8) < 0.85) { float br = (1.5 + (5.0 + 11.0 * h2(key + 9.1)) * z) * (1.0 + 0.3 * bt); vec2 bv = vec2(along - R - br, perp * sign(sin(da))); float bd = length(bv);
          vec2 ln2 = bv / max(br, 1.0); float lit = clamp(0.55 - 0.45 * dot(ln2, vec2(0.6, 0.6)), 0.0, 1.0); vec3 sh = col * (0.75 + 0.5 * lit) + vec3(1.0) * pow(max(0.0, 1.0 - length(ln2 + vec2(0.35, 0.35)) * 2.2), 3.0) * 0.6;   /* 구슬: 한쪽 밝고 반짝 하이라이트 */
          c = mix(c, sh, smoothstep(br, br - 1.2, bd) * smoothstep(0.02, 0.12, z)); } } }
  } else if (uK == 7) { /* Gold stars (형 샘플 2): 진홍 바탕에 금색 별이 세 겹으로 쏟아지며 돌고, 작은 반짝이 */
    c = uTW > 0.5 ? uTB * mix(0.72, 1.0, 1.0 - length(px / W - 0.5)) : mix(vec3(0.42, 0.0, 0.04), vec3(0.58, 0.02, 0.07), 1.0 - length(px / W - 0.5));   /* 바탕은 색상 따라 (형 2026-12-09), 별은 금색 그대로 */ float bt = pow(0.5 + 0.5 * cos(t * 6.28318 * 1.95), 6.0);
    for (int L = 0; L < 4; L++) { float fl = float(L), cs = fl == 0.0 ? 34.0 : fl == 1.0 ? 58.0 : fl == 2.0 ? 96.0 : 190.0, vy = fl == 0.0 ? 40.0 : fl == 1.0 ? 70.0 : fl == 2.0 ? 120.0 : 230.0;
      vec2 g = (px + vec2(sin(t * 0.4 + fl) * 20.0, -t * vy)) / cs + fl * 7.3, id = floor(g); if (h2(id + fl) > (fl == 3.0 ? 0.35 : 0.8)) continue;
      vec2 lp = (fract(g) - 0.5 - (vec2(h2(id + 1.1), h2(id + 2.2)) - 0.5) * 0.25) * cs; float ro = t * (h2(id + 3.3) - 0.5) * 3.0 + h2(id + 4.4) * 6.28, cr = cos(ro), sr = sin(ro); lp = mat2(cr, -sr, sr, cr) * lp;
      float sz = cs * (fl == 3.0 ? 0.34 : 0.30) * (0.7 + 0.3 * h2(id + 5.5)) * (1.0 + 0.12 * bt), d = sdStar5(lp, sz, 0.45), bl = fl == 3.0 ? 6.0 : fl == 2.0 ? 1.2 : 0.8;
      float sh = 0.55 + 0.45 * dot(normalize(lp + 0.001), vec2(-0.6, -0.8)); vec3 gold = mix(vec3(0.55, 0.32, 0.02), vec3(1.0, 0.86, 0.30), sh) * (fl == 0.0 ? 0.7 : 1.0);
      c = mix(c, gold, smoothstep(bl, -bl, d) * (fl == 3.0 ? 0.75 : 1.0)); }
    vec2 sg = px / 9.0, sid = floor(sg); if (h2(sid + 50.0) > 0.985) { float tw = pow(max(0.0, sin(t * (2.0 + 4.0 * h2(sid + 51.0)) + h2(sid) * 40.0)), 8.0); c += vec3(1.0, 0.85, 0.9) * tw * smoothstep(0.35, 0.0, length(fract(sg) - 0.5)); }
  } else if (uK == 8) { /* Lightning (형 샘플 3, 2026-12-09 다시): 흘러가는 게 아니라 제자리에서 1초에 6번 툭툭 모양이 바뀜(만화식) + 노란 Z 번개가 여기저기서 생겼다 사라짐 */
    float bt = pow(0.5 + 0.5 * cos(t * 6.28318 * 1.95), 6.0), tb = floor(t * 6.0); vec2 jb = (vec2(h(tb * 1.7), h(tb * 2.3 + 5.0)) - 0.5);
    vec2 rp = mat2(0.866, 0.5, -0.5, 0.866) * px; c = uTW > 0.5 ? uTB : vec3(0.80, 0.0, 0.22);   /* 바탕·번개는 기기 색 따라 (형 2026-12-09), 검은 조각은 그대로 */
    vec2 q1 = vec2((rp.x + t * 25.0) / 150.0 + jb.x * 0.10, rp.y / 13.0 + jb.y * 0.12); float k1 = ln(q1) * 0.72 + ln(q1 * vec2(2.7, 1.9) + 3.0 + jb * 0.4) * 0.28;
    vec3 shd = dot(c, vec3(0.3, 0.59, 0.11)) < 0.10 ? vec3(0.30) : vec3(0.0); c = mix(c, shd, smoothstep(0.585, 0.597, k1));   /* 검정 색상일 땐 조각을 회색으로 */   /* 뾰족한 검은 조각 — 매 칸마다 조금씩 모양이 바뀜 */
    vec2 dg = px / 7.0 + jb * 3.0, did = floor(dg); if (h2(did + 70.0 + tb) > 0.985) c = mix(c, shd, smoothstep(0.35, 0.15, length(fract(dg) - 0.5)));   /* 깜빡이는 점 */
    vec2 pxd = px - vec2(t * 10.0, 0.0), bc = vec2(190.0), bg = pxd / bc, bid = floor(bg);   /* 흐르는 좌표로 칸을 나눔 — 예전엔 시간이 지나면 음표가 칸 밖으로 흘러가 사라짐 (형 2026-12-09 '음표가 없어졌어') */   /* 음표는 번개보다 촘촘히 */
    for (int dy = -1; dy <= 1; dy++) for (int dx = -1; dx <= 1; dx++) { vec2 id = bid + vec2(dx, dy); float ph0 = h2(id + 31.0), cyc = t / 1.6 + ph0, life = fract(cyc); vec2 sd = id + floor(cyc) * 7.31;   /* 1.6초마다 새 모양으로 다시 생김 */
      if (h2(sd + 21.0) > 0.55) continue; float grow = smoothstep(0.0, 0.10, life) * (1.0 - smoothstep(0.82, 1.0, life));
      float L = mix(70.0, 130.0, h2(sd + 24.0)) * (0.55 + 0.45 * grow), an = (h2(sd + 27.0) - 0.5) * 0.6 + sin(t * 3.0 + ph0 * 6.28) * 0.12 + 0.10 * bt, ca = cos(an), sa = sin(an);   /* 형 2026-12-09: 번개 대신 음표 — 생겼다 사라지며 박자에 살짝 까딱 */
      vec2 o = (id + 0.2 + vec2(h2(sd + 22.0), h2(sd + 23.0)) * 0.6) * bc + vec2(0.0, -life * 30.0), lp = mat2(ca, sa, -sa, ca) * (pxd - o) / L;   /* 위로 살짝 떠오름 */
      float d, ty = floor(h2(sd + 29.0) * 6.0);   /* 형 2026-12-09 '딱딱하다' → 둥글고 통통한 손그림 음표 여러 종류 */
      if (ty < 1.0) { d = smN(elN(lp, vec2(-0.08, 0.32), vec2(0.20, 0.15), -0.45), sgN(lp, vec2(0.09, 0.28), vec2(0.10, -0.46)) - 0.045, 0.06); d = min(d, min(min(sgN(lp, vec2(0.10, -0.46), vec2(0.27, -0.33)), sgN(lp, vec2(0.27, -0.33), vec2(0.33, -0.16))), sgN(lp, vec2(0.33, -0.16), vec2(0.25, 0.0))) - 0.05); }   /* ♪ */
      else if (ty < 2.0) { d = min(elN(lp, vec2(-0.38, 0.36), vec2(0.17, 0.13), -0.45), elN(lp, vec2(0.20, 0.30), vec2(0.17, 0.13), -0.45)); d = smN(d, min(sgN(lp, vec2(-0.23, 0.33), vec2(-0.23, -0.40)), sgN(lp, vec2(0.35, 0.27), vec2(0.35, -0.48))) - 0.04, 0.05); d = smN(d, sgN(lp, vec2(-0.23, -0.40), vec2(0.35, -0.48)) - 0.075, 0.04); }   /* ♫ */
      else if (ty < 3.0) { d = min(elN(lp, vec2(-0.38, 0.36), vec2(0.17, 0.13), -0.45), elN(lp, vec2(0.20, 0.30), vec2(0.17, 0.13), -0.45)); d = smN(d, min(sgN(lp, vec2(-0.23, 0.33), vec2(-0.23, -0.40)), sgN(lp, vec2(0.35, 0.27), vec2(0.35, -0.48))) - 0.04, 0.05); d = smN(d, min(sgN(lp, vec2(-0.23, -0.40), vec2(0.35, -0.48)), sgN(lp, vec2(-0.23, -0.22), vec2(0.35, -0.30))) - 0.06, 0.04); }   /* ♬ */
      else if (ty < 4.0) { d = smN(abs(elN(lp, vec2(-0.08, 0.32), vec2(0.20, 0.15), -0.45)) - 0.045, sgN(lp, vec2(0.11, 0.27), vec2(0.11, -0.48)) - 0.045, 0.04); }   /* 2분음표 (속 빈) */
      else if (ty < 5.0) { d = min(min(sgN(lp, vec2(-0.12, -0.42), vec2(-0.16, 0.42)), sgN(lp, vec2(0.14, -0.45), vec2(0.10, 0.39))) - 0.05, min(sgN(lp, vec2(-0.36, -0.08), vec2(0.34, -0.20)), sgN(lp, vec2(-0.36, 0.20), vec2(0.34, 0.08))) - 0.065); }   /* # */
      else { d = smN(sgN(lp, vec2(-0.14, -0.50), vec2(-0.14, 0.38)) - 0.045, abs(elN(lp, vec2(0.02, 0.18), vec2(0.17, 0.21), 0.5)) - 0.045, 0.04); }   /* ♭ */
      d -= 0.0 * bt; c = mix(c, uTW > 0.5 ? mix(uTint, vec3(1.0), 0.55) : vec3(1.0, 0.95, 0.0), 0.5 * smoothstep(0.8, -0.8, d * L)); }   /* 음표 투명도 50% (형 2026-12-09) */
  } else if (uK == 13) { /* Staff (형 2026-12-10): 오선지가 물결치며 흐르고, 그 위 음표가 박자마다 다른 음으로 깡충 뛰며 춤춤 */
    c = uTW > 0.5 ? uTB : vec3(0.05, 0.09, 0.25); c *= 0.82 + 0.3 * (1.0 - px.y / max(W.y, 1.0)); vec3 ink = dot(c, vec3(0.3, 0.59, 0.11)) > 0.5 ? vec3(0.0) : vec3(1.0);   /* 밝은 바탕=검정, 어두운 바탕=흰색 */
    float S = 9.0, P = max(min(W.x, W.y) / 4.2, 80.0), fl = t * 34.0,   /* 형 2026-12-10: 가로 화면에 오선지 4개쯤 보이게 촘촘히 */
    ink1 = 0.0, ink2 = 0.0;
    for (int k = -1; k <= 1; k++) { float si = floor(px.y / P) + float(k), ph = h(si * 3.7 + 1.0) * 6.28, xw = px.x + fl;
      float A1 = 11.0 + 5.0 * sin(t * 0.37 + ph), y0 = (si + 0.5) * P, yw = y0 + A1 * sin(xw * 0.0062 + t * 1.1 + ph) + 4.0 * sin(xw * 0.017 - t * 0.8 + ph * 2.0);
      float dy0 = A1 * 0.0062 * cos(xw * 0.0062 + t * 1.1 + ph) + 4.0 * 0.017 * cos(xw * 0.017 - t * 0.8 + ph * 2.0), nrm = inversesqrt(1.0 + dy0 * dy0);
      float rel = (px.y - yw) * nrm; if (abs(rel) < 2.6 * S) { float dl = abs(rel - (clamp(floor(rel / S + 0.5), -2.0, 2.0)) * S); ink1 = max(ink1, smoothstep(1.3, 0.3, dl));   /* 다섯 줄 */
        float bx = mod(xw + h(si) * 400.0, 190.0); if (abs(rel) < 2.0 * S + 0.6) ink1 = max(ink1, smoothstep(1.3, 0.3, abs(bx - 95.0) * nrm)); }   /* 마디 줄 — 형 2026-12-10 '마디도 좀' → 420에서 190 간격으로 */
      float cw = 48.0, cx = floor(xw / cw);
      for (int j = -1; j <= 1; j++) { float ci = cx + float(j); vec2 id = vec2(ci, si); if (h2(id + 5.0) > 0.62) continue;
        float nx = (ci + 0.25 + 0.5 * h2(id + 6.0)) * cw, sx = nx - fl;   /* 음표 머리의 화면 x */ float bu = mod(nx + h(si) * 400.0, 190.0) - 95.0; if (abs(bu + 2.0) < 17.0) continue;   /* 형 2026-12-10: 마디 줄과 겹치는 음표는 빼서 떨어뜨림 */
        float ys = y0 + A1 * sin(nx * 0.0062 + t * 1.1 + ph) + 4.0 * sin(nx * 0.017 - t * 0.8 + ph * 2.0), sl = A1 * 0.0062 * cos(nx * 0.0062 + t * 1.1 + ph) + 4.0 * 0.017 * cos(nx * 0.017 - t * 0.8 + ph * 2.0);
        float bp = t * 2.0 + h2(id + 7.0), bk = floor(bp), bf = fract(bp), m = smoothstep(0.55, 1.0, bf);
        float p0 = floor(h2(id + bk * 3.1) * 9.0) - 4.0, p1 = floor(h2(id + (bk + 1.0) * 3.1) * 9.0) - 4.0, pit = mix(p0, p1, m);   /* 박자마다 줄·칸 사이로 다른 음 */
        float hop = sin(m * 3.14159) * S * 1.6, L = S * 3.4, an = atan(sl) + sin(t * 4.0 + h2(id + 8.0) * 6.28) * 0.16 + (m - 0.5) * 0.25 * sin(m * 3.14159), ca = cos(an), sa = sin(an);
        vec2 hd = vec2(sx, ys + pit * S * 0.5 - hop), lp = mat2(ca, sa, -sa, ca) * (px - hd) / L + vec2(-0.08, 0.32);   /* 머리 자리를 음 높이에 맞춤 */
        if (abs(lp.x) > 0.9 || lp.y < -0.9 || lp.y > 1.25) continue; float d, ty = floor(h2(id + 9.0) * 4.0);
        if (ty < 1.0) { d = smN(elN(lp, vec2(-0.08, 0.32), vec2(0.20, 0.15), -0.45), sgN(lp, vec2(0.09, 0.28), vec2(0.10, -0.46)) - 0.045, 0.06); d = min(d, min(min(sgN(lp, vec2(0.10, -0.46), vec2(0.27, -0.33)), sgN(lp, vec2(0.27, -0.33), vec2(0.33, -0.16))), sgN(lp, vec2(0.33, -0.16), vec2(0.25, 0.0))) - 0.05); }   /* ♪ */
        else if (ty < 2.0) { d = smN(abs(elN(lp, vec2(-0.08, 0.32), vec2(0.20, 0.15), -0.45)) - 0.045, sgN(lp, vec2(0.11, 0.27), vec2(0.11, -0.48)) - 0.045, 0.04); }   /* 2분음표 */
        else if (ty < 3.0) { d = smN(elN(lp, vec2(-0.08, 0.32), vec2(0.20, 0.15), -0.45), sgN(lp, vec2(0.10, 0.28), vec2(0.10, -0.48)) - 0.045, 0.05); }   /* 4분음표 */
        else { d = smN(abs(elN(lp, vec2(-0.08, 0.32), vec2(0.20, 0.15), -0.45)) - 0.045, sgN(lp, vec2(-0.27, 0.37), vec2(-0.27, 1.12)) - 0.045, 0.04); }   /* 형 2026-12-10 '머리만 있는 애들' → 온음표 대신 기둥이 아래로 달린 2분음표 */
        ink2 = max(ink2, smoothstep(0.8, -0.8, d * L)); } }
    c = mix(c, ink, 0.42 * ink1); c = mix(c, ink, 0.3 * ink2);   /* 형 2026-12-10: 음표는 약하게, 진하기 30% */
  } else if (uK == 14) { /* Studio EQ (형 2026-12-10 '이퀄라이저 고급화'): 오디오 기기 분석기처럼 칸으로 나뉜 LED 막대 — 가운데 줄에서 위아래로, 꺼진 칸도 희미하게 보이고, 맨 끝 피크 칸은 잠깐 머물다 천천히 내려옴. 아래쪽은 유리에 비친 듯 흐리게 */
    vec3 tc = uTW > 0.5 ? uTint : vec3(1.0, 0.62, 0.20);
    c = uTW > 0.5 ? uTB * 0.35 : vec3(0.018, 0.016, 0.020); float cy = W.y * 0.78, dy = abs(px.y - cy); c += tc * 0.035 * exp(-dy * dy / (W.y * W.y * 0.06));   /* 바닥 줄은 화면 아래쪽(기기 밑) — 막대가 위로 솟고, 줄 아래는 유리 바닥에 비친 모습 */
    float N = float(uBN), pad = W.x * 0.05, slot = (W.x - pad * 2.0) / N, bw = slot * 0.70, MH = W.y * 0.25, sg = 6.0, sh = 3.8, ns = floor(MH / sg);
    float k = floor((px.x - pad) / slot), fx = px.x - pad - (k + 0.5) * slot;
    if (k >= 0.0 && k < N) { int ki = int(k); float si = floor(dy / sg), fy = dy - si * sg - 1.2, ref = px.y > cy ? 0.38 * smoothstep(W.y * 0.20, 0.0, dy) : 1.0;   /* 아래 = 비친 모습, 멀수록 흐려짐 */
      float seg = smoothstep(bw * 0.5 + 0.7, bw * 0.5 - 0.7, abs(fx)) * smoothstep(-0.7, 0.7, fy) * smoothstep(sh + 0.7, sh - 0.7, fy) * step(si, ns - 1.0);
      float lit = clamp((uB[ki] - 0.06) / 0.94, 0.0, 1.0) * ns, pk = floor(clamp((uP[ki] - 0.06) / 0.94, 0.0, 1.0) * ns),   /* 형 2026-12-10: 기기 밑 띠 안에서 오르내림이 다 보이게 높이 25% */ on = si < floor(lit) ? 1.0 : (si < lit ? fract(lit) : 0.0), pr = si / max(ns, 1.0);
      vec3 col = mix(tc * 0.62, mix(tc, vec3(1.0), 0.42), smoothstep(0.0, 1.0, pr)) * (1.0 + 0.25 * pr);   /* 아래는 깊은 색, 위로 갈수록 밝게 */
      c += tc * 0.06 * seg;   /* 꺼진 칸 격자 */
      c = mix(c, col * ref, seg * on);
      if (si == pk && pk > floor(lit) && pk > 0.0) c = mix(c, mix(tc, vec3(1.0), 0.65) * ref, seg * 0.95);   /* 피크 칸 */
      c += tc * 0.10 * ref * smoothstep(lit * sg + 10.0, 0.0, dy) * exp(-abs(fx) / slot) * step(0.02, uB[ki]); }   /* 은은한 빛 번짐 */
    c += tc * 0.22 * exp(-dy / 0.9) * smoothstep(0.0, pad, px.x) * smoothstep(W.x, W.x - pad, px.x);   /* 가운데 가는 기준선 */
  } else if (uK == 16) { /* Glow (형 2026-12-10 그림 'MUSIC BACKGROUND', Studio EQ 대신): 화면 가운데 빛 띠 — 가는 세로 빛줄기들이 소리처럼 위아래로 번쩍이고, 흐릿한 음표가 천천히 떠오름 */
    c = uTW > 0.5 ? uTB : vec3(0.05, 0.02, 0.10); vec3 bg0 = c; float cy = W.y * 0.5, dy = abs(px.y - cy), amp = 0.35 + 0.65 * uG, gw = 0.0;
    float env = 0.45 + 0.55 * vn(vec2(px.x * 0.0035 + t * 0.12, 3.0));   /* 띠의 굵기가 가로로 넘실 */
    for (int L = 0; L < 3; L++) { float fl = float(L), cwd = mix(2.5, 8.0, fl * 0.5), xi = floor(px.x / cwd), fx = fract(px.x / cwd);
      float sp = vn(vec2(xi * 0.37 + fl * 17.0, t * (1.4 + 1.2 * h(xi + fl * 31.0)))), ht = max(W.y * (0.04 + 0.42 * sp * sp * env) * amp * mix(1.0, 0.65, fl * 0.5), 1.0);
      gw += exp(-pow(dy / ht, 1.5)) * mix(0.35, 1.0, smoothstep(0.5, 0.05, abs(fx - 0.5))) * mix(0.75, 0.40, fl * 0.5); }
    float hx = vn(vec2(px.x * 0.0028 - t * 0.08, 9.0)), tip = smoothstep(0.0, W.y * 0.22, dy);
    vec3 mg = vec3(1.0, 0.12, 0.62), bl = vec3(0.22, 0.55, 1.0); if (uTW > 0.5) { mg = uTint; bl = mix(uTint, vec3(1.0), 0.45); }
    vec3 lc = mix(mix(mg, bl, smoothstep(0.38, 0.68, hx)), bl, tip * 0.6);   /* 가운데 분홍, 끝으로 갈수록 파랑 */
    float core = exp(-pow(dy / (W.y * 0.03), 2.0)) * (0.5 + 0.5 * env) * amp, halo = exp(-pow(dy / (W.y * 0.2), 2.0)) * env;
    vec3 add = lc * (gw * 1.3 + halo * 0.3) + vec3(1.0, 0.9, 0.97) * core * 0.75; c = bg0 + (vec3(1.0) - exp(-add * 1.5)) * (vec3(1.0) - bg0);
    vec3 ink = dot(bg0, vec3(0.3, 0.59, 0.11)) > 0.5 ? vec3(0.0) : vec3(1.0); float ink2 = 0.0, CZ = 110.0, sd = px.y < cy ? -1.0 : 1.0; vec2 q = vec2(px.x, dy - t * 38.0);   /* 형 2026-12-10 '이퀄라이저 중심에서 양방향': 가운데 선에서 태어나 위·아래로 날아감 (거리 좌표에서 칸을 나누고, 그릴 땐 원래 방향) */
    for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) { vec2 id = floor(q / CZ) + vec2(float(a), float(b)), ih = id + sd * 17.3; if (h2(ih + 5.0) > 0.5) continue;
      float Ls = mix(18.0, 38.0, h2(ih + 2.0)), an = 0.25 * sin(t * 0.9 + h2(ih + 8.0) * 6.28) - 0.1;
      vec2 hd = (id + 0.2 + 0.6 * vec2(h2(ih + 3.0), h2(ih + 4.0))) * CZ + vec2(10.0 * sin(t * 0.6 + h2(ih) * 6.28), 0.0), lp = mat2(cos(an), sin(an), -sin(an), cos(an)) * (vec2(q.x - hd.x, (q.y - hd.y) * sd)) / Ls + vec2(-0.08, 0.32); float vy = hd.y + t * 38.0, fd = smoothstep(10.0, 60.0, vy) * smoothstep(W.y * 0.5, W.y * 0.22, vy);   /* 가운데서 나타나 멀어지며 사라짐 */
      if (abs(lp.x) > 0.9 || lp.y < -0.9 || lp.y > 1.25) continue; float d, ty = floor(h2(ih + 9.0) * 4.0);
      if (ty < 1.0) { d = smN(elN(lp, vec2(-0.08, 0.32), vec2(0.20, 0.15), -0.45), sgN(lp, vec2(0.09, 0.28), vec2(0.10, -0.46)) - 0.045, 0.06); d = min(d, min(min(sgN(lp, vec2(0.10, -0.46), vec2(0.27, -0.33)), sgN(lp, vec2(0.27, -0.33), vec2(0.33, -0.16))), sgN(lp, vec2(0.33, -0.16), vec2(0.25, 0.0))) - 0.05); }
      else if (ty < 2.0) { d = smN(abs(elN(lp, vec2(-0.08, 0.32), vec2(0.20, 0.15), -0.45)) - 0.045, sgN(lp, vec2(0.11, 0.27), vec2(0.11, -0.48)) - 0.045, 0.04); }
      else if (ty < 3.0) { d = smN(elN(lp, vec2(-0.08, 0.32), vec2(0.20, 0.15), -0.45), sgN(lp, vec2(0.10, 0.28), vec2(0.10, -0.48)) - 0.045, 0.05); }
      else { d = min(smN(elN(lp, vec2(-0.08, 0.32), vec2(0.20, 0.15), -0.45), sgN(lp, vec2(0.10, 0.28), vec2(0.10, -0.46)) - 0.045, 0.05), sgN(lp, vec2(0.10, -0.46), vec2(0.30, -0.36)) - 0.06); }
      ink2 = max(ink2, smoothstep(0.8, -0.8, d * Ls) * fd * (0.75 + 0.25 * sin(t * 1.3 + h2(ih + 1.0) * 6.28))); }
    c = mix(c, ink, 0.5 * ink2);
  } else if (uK == 15) { /* Waterfall (형 2026-12-10 그림 '물리적 현실'): 주파수×시간×세기 3D 철망 — 그림처럼 비스듬히 본 촘촘한 그물. 앞줄부터 보며 이 점을 처음 가리는 줄에서 멈춤(빠름) */
    c = uTW > 0.5 ? uTB : vec3(0.03, 0.05, 0.12); vec3 bg0 = c;
    float amp = 0.35 + 0.65 * uG, cx = W.x * 0.5, HH = max(W.y * 0.22, 90.0);
    for (int i = 0; i < 74; i++) { float fi = float(i), z = (fi - 10.0) / 63.0,   /* 형 2026-12-10 '아래로 10줄 더': 앞쪽(z<0)에 10줄 추가 — 물결이 높아 아래가 비던 것 */ s = mix(1.65, 1.25, z), cxr = cx - W.x * 0.04 + z * W.x * 0.10, mW = min(W.x, W.y), by = mix(W.y * 1.04 + 0.12 * mW, -W.y * 0.03 - 0.12 * mW, (z < 0.0 ? z : pow(z, 0.85)))   /* 형 2026-12-10 '여백 없이 꽉': 위·옆·모서리까지 그물로 채움 */ + (px.x - cxr) / W.x * mW * mix(-0.40, -0.24, z)   /* 기울기는 화면 짧은 변 기준 — 가로 화면에서 오른쪽 아래가 비던 것 (형 2026-12-10) */, sc = HH * mix(1.0, 0.55, z), lw = mix(0.75, 0.45, z);   /* 먼 줄일수록 오른쪽·위로 — 비스듬한 시점, 줄은 오른쪽으로 갈수록 올라감 */
      if (px.y < by - sc * 1.4 - lw - 1.0) continue;   /* 이 줄의 가장 높은 봉우리보다도 위 → 안 가림, 더 먼 줄로 */
      float f = (px.x - cxr) / (W.x * 0.5 * s); if (abs(f) > 1.0) continue; float wv = z * 3.0 - t * 0.28, u = f * 0.5 + 0.5, us = u - t * 0.038;   /* 형 2026-12-10 '반반 효과': 앞으로 밀려오기 반 + 옆으로 흐르기 반 */   /* 형 2026-12-10 '파도타기처럼 흐름 → 위아래보다 좌우로': 시간은 가로 좌표에 더해서 지형 전체가 왼쪽→오른쪽으로 밀려감 */
      float hgt = 0.06 + 0.10 * vn(vec2(us * 5.0, wv * 1.2)) + 0.04 * vn(vec2(us * 17.0, wv * 3.0)) + 0.10 * (0.5 + 0.5 * sin(us * 18.0 + wv * 2.0));   /* 넓은 기복 + 잔결 + 비스듬히 밀려오는 너울 */   /* 넓은 기복 + 잔결 */
      for (int k = 0; k < 7; k++) { float fk = float(k), pc = 0.09 + 0.13 * fk + 0.05 * sin(wv * 2.0 + fk * 2.3), a = pow(vn(vec2(fk * 3.7, wv * (1.1 + 0.15 * fk))), 2.0) * (0.95 - 0.07 * fk),   /* 봉우리 줄기가 구불구불 이어져 앞으로 흘러옴 */ w = 0.018 + 0.022 * h(fk + 3.0); float du = fract(us - pc + 0.5) - 0.5; hgt += a * exp(-pow(du / w, 2.0)); }   /* 봉우리도 옆으로 흘러감(끝에서 반대편으로 이어짐) */
      hgt *= amp * smoothstep(1.0, 0.88, abs(f)); float yc = by - hgt * sc;
      if (px.y < yc - lw - 0.8) continue;   /* 이 줄 위쪽 → 더 먼 줄이 보임 */
      float fade = mix(0.60, 0.30, z), hn = clamp(hgt / max(amp, 0.3) * 1.5 - 0.1, 0.0, 1.0) * 4.0;
      vec3 lc = hn < 1.0 ? mix(vec3(0.15, 0.40, 1.0), vec3(0.58, 0.32, 1.0), hn) : hn < 2.0 ? mix(vec3(0.58, 0.32, 1.0), vec3(1.0, 0.30, 0.62), hn - 1.0) : hn < 3.0 ? mix(vec3(1.0, 0.30, 0.62), vec3(1.0, 0.58, 0.20), hn - 2.0) : mix(vec3(1.0, 0.58, 0.20), vec3(1.0, 0.92, 0.45), hn - 3.0); lc = mix(lc, vec3(1.0), 0.12);   /* 형 '컬러로': 높이 따라 파랑→보라→분홍→주황→노랑 */
      c = mix(bg0, lc * 0.25, 0.35 * fade * (1.0 - smoothstep(yc, yc + 40.0, px.y)));   /* 면에 은은한 색 */
      float cl = abs(fract(u * 56.0 + 0.5) - 0.5) / (56.0 / (W.x * s * uD)); if (px.y > yc) c = mix(c, lc, fade * 0.38 * smoothstep(1.1, 0.2, cl));   /* 세로 철망 줄 (촘촘히) */
      c = mix(c, lc, min(1.0, fade * 1.35) * smoothstep(lw + 0.8, lw - 0.4, abs(px.y - yc))); break; }
  } else if (uK == 10) { /* Dot EQ (형 2026-12-09 'Ring의 수평 버전'): 가운데 가로줄에서 위아래로 점 막대가 촘촘히 오르내림, Ring과 같은 무지갯빛 점 */
    float bt = pow(0.5 + 0.5 * cos(t * 6.28318 * 1.95), 6.0), sp = 8.0, col = floor(px.x / sp), fx = fract(px.x / sp) - 0.5, cy = W.y * 0.5, dy = abs(px.y - cy), MH = W.y * 0.42;
    float lev = (0.25 + 0.75 * (0.6 * vn(vec2(col * 0.9, t * 2.2)) + 0.4 * vn(vec2(col * 0.15, t * 1.1))) * (0.75 + 0.25 * bt)) * (0.55 + 0.45 * sin(clamp(px.x / W.x, 0.0, 1.0) * 3.14159)), Lh = MH * lev, pr = dy / MH;
    float dot1 = smoothstep(0.42, 0.18, length(vec2(fx * sp, fract(dy / 8.0) * 8.0 - 4.0) / vec2(3.0, 3.0))), ins = smoothstep(Lh, Lh - 6.0, dy);
    vec3 iri = 0.6 + 0.4 * cos(6.28318 * (vec3(0.0, 0.33, 0.67) + px.x / W.x * 1.2 + pr * 1.3 + t * 0.15)); iri = mix(vec3(0.55, 0.95, 1.0), iri, 0.55);
    vec3 g1 = vec3(0.25, 0.55, 0.75), g2 = vec3(0.6, 0.8, 1.0); if (uTW > 0.5) { iri = uTint * (0.85 + 0.15 * cos(6.28318 * (px.x / W.x + t * 0.15))); g1 = uTint * 0.6; g2 = mix(uTint, vec3(1.0), 0.4); }   /* 기기 색 따라가기 (형 2026-12-09) */
    c = mix(iri, vec3(1.0), 0.35 * (1.0 - pr)) * dot1 * ins * (1.6 + 1.0 * (1.0 - pr)) * (0.9 + 0.4 * bt);
    c += g1 * exp(-abs(dy - Lh) / 24.0) * 0.12 + g2 * exp(-dy / 10.0) * 0.30;
  } else if (uK == 9) { /* Ring (형 샘플 5): 검은 바탕에 점으로 된 빛살 원판이 돌며 박자에 맞춰 늘었다 줄었다 */
    float bt = pow(0.5 + 0.5 * cos(t * 6.28318 * 1.95), 6.0); vec2 p = px - W * vec2(0.5, 0.42); float r = length(p), RR = max(W.x, W.y) * 0.46, an = atan(p.y, p.x) + t * 0.25;
    c = vec3(0.0); float NS = 190.0, sf = (an / 6.28318 + 0.5) * NS, sid = floor(sf), fa = fract(sf) - 0.5;
    float lev = 0.45 + 0.55 * vn(vec2(sid * 0.37, t * 1.6)) * (0.75 + 0.25 * bt), Lr = RR * (0.35 + 0.65 * lev);
    float pr = r / RR, rc = (floor(r / 8.0) + 0.5) * 8.0, nk = max(1.0, floor(6.28318 * rc / 8.0)), fa2 = fract((an / 6.28318 + 0.5) * nk) - 0.5, dot1 = smoothstep(0.42, 0.18, length(vec2(fa2 * rc * 6.28318 / nk, fract(r / 8.0) * 8.0 - 4.0) / vec2(3.0, 3.0)));   /* 형 2026-12-10: 원마다 점 개수를 둘레에 맞춰 어디서나 8px 간격 — 가운데서 점이 붙어 LP 홈처럼 보이던 것 */
    float ins = step(6.0, r) * smoothstep(Lr, Lr - 6.0, r);   /* 형 2026-12-10 '가운데 LP 모양이 기존 LP랑 헷갈림 → 같은 점으로': 가운데 구멍 없이 점으로 채움 */
    vec3 iri = 0.6 + 0.4 * cos(6.28318 * (vec3(0.0, 0.33, 0.67) + an * 0.32 + pr * 1.3 + t * 0.15)); iri = mix(vec3(0.55, 0.95, 1.0), iri, 0.55);
    vec3 g1 = vec3(0.25, 0.55, 0.75), g2 = vec3(0.6, 0.8, 1.0), g3 = vec3(0.85, 0.92, 1.0); if (uTW > 0.5) { iri = uTint * (0.85 + 0.15 * cos(an * 2.0 + t * 0.5)); g1 = uTint * 0.6; g2 = mix(uTint, vec3(1.0), 0.4); g3 = mix(uTint, vec3(1.0), 0.5); }   /* 기기 색 따라가기 (형 2026-12-09) */
    c += mix(iri, vec3(1.0), 0.35 * (1.0 - pr)) * dot1 * ins * (1.1 + 0.8 * (1.0 - pr)) * (0.9 + 0.4 * bt);
    /* 가운데 LP 홈 무늬(rings)·흰 빛 뺌 (형 2026-12-10) */
    c += g1 * exp(-abs(r - Lr) / 24.0) * 0.18;
  } else { /* 별밤: 은하수 빛 + 별 세 겹, 하나씩 반짝, 아주 느리게 흐름 */
    float s = min(uR.x, uR.y); vec2 uv = fc / s, A = uR / s;
    c = mix(vec3(0.035, 0.05, 0.10), vec3(0.06, 0.09, 0.17), fc.y / uR.y);
    vec2 q = (uv - A * 0.5) * vec2(0.6, 1.6); c += vec3(0.10, 0.12, 0.24) * exp(-dot(q, q) * 2.0) * (0.8 + 0.2 * sin(q.x * 7.0 + q.y * 3.0 + t * 0.05));
    for (int L = 0; L < 3; L++) { float fl = float(L), sc = 70.0 - fl * 22.0; vec2 g = (uv + vec2(t * 0.004 * (1.0 + fl), 0.0)) * sc, id = floor(g); float r0 = h2(id + fl * 17.0);
      if (r0 > 0.86 + fl * 0.03) { vec2 off = vec2(h2(id + 3.1), h2(id + 7.7)) * 0.6 + 0.2; float d = length(fract(g) - off), tw = 0.55 + 0.45 * sin(t * (1.0 + 3.0 * h2(id + 9.3)) + r0 * 80.0);
        c += vec3(0.9, 0.93, 1.0) * smoothstep(0.06 + 0.06 * fl, 0.0, d) * tw * (0.6 + 0.4 * fl); } }
  }
  o = vec4(c, 1.0); }`));
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); motProg = { p, vao: gl.createVertexArray() }; for (const n of ['uR', 'uO', 'uT', 'uD', 'uK', 'uTop', 'uBot', 'uN', 'uM', 'uML', 'uB', 'uP', 'uBN', 'uC0', 'uC1', 'uBW', 'uG', 'uI', 'uIA', 'uIK', 'uIX', 'uTint', 'uTW', 'uTB', 'uJ', 'uSun', 'uV']) motProg[n] = gl.getUniformLocation(p, n); }
  const on = [gl.BLEND, gl.DEPTH_TEST, gl.CULL_FACE].map((c) => [c, gl.isEnabled(c)]), dm = gl.getParameter(gl.DEPTH_WRITEMASK), pr = gl.getParameter(gl.CURRENT_PROGRAM), vp = gl.getParameter(gl.VIEWPORT), T = (performance.now() / 1000) % 3600, Dp = Math.max(0.5, vp[2] / Math.max(1, innerWidth));
  gl.useProgram(motProg.p); gl.bindVertexArray(motProg.vao); gl.uniform2f(motProg.uR, vp[2], vp[3]); gl.uniform2f(motProg.uO, vp[0], vp[1]); gl.uniform1f(motProg.uT, T); gl.uniform1f(motProg.uD, Dp); const IMK = motK === 'analog' ? 0 : motK === 'hall' ? 1 : motK === 'jazz' ? 2 : motK === 'mine' ? 3 : motK === 'parade' || motK === 'grid' || motK === 'graf' || motK === 'blk' ? 5 : -1, ERT = motK === 'earth', itx = ERT ? motTex(gl, 'earth-day') : IMK >= 0 ? (IMK === 5 ? (motK === 'grid' ? patTex(gl) : motK === 'graf' ? grafTex(gl) : motK === 'blk' ? blkTex(gl) : parTex(gl)) : motTex(gl, motK)) : null, jtx = ERT ? motTex(gl, 'earth-night') : null; if ((IMK >= 0 || ERT) && (!itx || (ERT && !jtx))) { gl.useProgram(pr); gl.bindVertexArray(null); return; }   /* 그림 받는 동안은 바탕색만 */
  gl.uniform1i(motProg.uK, ERT ? 11 : IMK >= 0 ? 4 : motK === 'lights' ? 0 : motK === 'sky' ? 1 : motK === 'spec' ? 3 : motK === 'bokeh' ? 5 : motK === 'burst' ? 6 : motK === 'gold' ? 7 : motK === 'bolt' ? 8 : motK === 'ring' ? 9 : motK === 'deq' ? 10 : motK === 'wave' ? 12 : motK === 'staff' ? 13 : motK === 'eq' ? 14 : motK === 'wfall' ? 15 : motK === 'glow' ? 16 : 2); let pa6 = 0, pb6 = null; if (itx) { pa6 = gl.getParameter(gl.ACTIVE_TEXTURE); gl.activeTexture(gl.TEXTURE6); pb6 = gl.getParameter(gl.TEXTURE_BINDING_2D); gl.bindTexture(gl.TEXTURE_2D, itx); gl.uniform1i(motProg.uI, 6); gl.uniform1f(motProg.uIA, IMK === 3 ? ((motImg.mine && motImg.mine.asp) || 1.5) : IMK === 5 ? (motK === 'blk' ? BLK.m : motK === 'grid' ? PAT : motK === 'graf' ? GRF : PAR).cv.width / Math.max(1, (motK === 'blk' ? BLK.m : motK === 'grid' ? PAT : motK === 'graf' ? GRF : PAR).cv.height) : 1.5); gl.uniform1i(motProg.uIK, IMK); gl.uniform1f(motProg.uIX, IMK === 2 && innerWidth <= 700 ? 0.06 : 0.5); /* 휴대폰 Jazz: 색소폰·더블베이스 쪽 (Atlas와 같음) */ }
  let pb7 = null; if (jtx) { gl.activeTexture(gl.TEXTURE7); pb7 = gl.getParameter(gl.TEXTURE_BINDING_2D); gl.bindTexture(gl.TEXTURE_2D, jtx); gl.uniform1i(motProg.uJ, 7); gl.activeTexture(gl.TEXTURE6); const S = earthSun(); gl.uniform3fv(motProg.uSun, S); gl.uniform2f(motProg.uV, (-8 + 6 * Math.sin(Date.now() / 47000)) * Math.PI / 180, ((-new Date().getTimezoneOffset() / 60) * 15 - 40) * Math.PI / 180 + (Date.now() / 1000 % 300) / 300 * 2 * Math.PI); }   /* 지구가 5분에 한 바퀴 돌고(낮밤 경계가 화면을 지나감), 살짝 위아래로 흔들림 */   /* 지구: 밤 사진은 7번 칸, 해 방향, 보는 위치(위도 -15°, 경도 = 시간대) */
  if (motK === 'ring' || motK === 'deq' || motK === 'bolt') { const hx = dotTint(); gl.uniform1f(motProg.uTW, hx ? 1 : 0); if (hx) { const v = [1, 3, 5].map((i) => parseInt(hx.slice(i, i + 2), 16) / 255), mx = Math.max(...v, 0.01); gl.uniform3fv(motProg.uTint, v.map((x) => x / mx)); gl.uniform3fv(motProg.uTB, v); } if (motK === 'bolt') MOT_BG.bolt = hx ? [1, 3, 5].map((i) => parseInt(hx.slice(i, i + 2), 16) / 255) : [0.84, 0.04, 0.22]; }
  if (motK === 'bokeh') { let M = null; try { M = monoBg(); } catch (e) {} const mx = M ? Math.max(...M, 0.01) : 1, B = M ? M.map((x) => x / mx * 0.3) : [0, 0, 0]; gl.uniform1f(motProg.uTW, M ? 1 : 0); gl.uniform3fv(motProg.uTB, B); MOT_BG.bokeh = B; }   /* Bokeh 바탕: 고른 색을 같은 어둡기(가장 밝은 채널 30%)로 — 20%는 '검정이랑 별 차이 없다'(형 12/11), 남색도 보이게 밝기 맞춤. Off면 검정 */
  if (motK === 'staff') { let M = null; try { M = monoBg(); } catch (e) {} gl.uniform1f(motProg.uTW, M ? 1 : 0); if (M) { gl.uniform3fv(motProg.uTB, M); MOT_BG.staff = M; } else MOT_BG.staff = [0.05, 0.09, 0.25]; }   /* Staff 바탕도 색상 따라감 */
  if (motK === 'gold') { let M = null; try { M = monoBg(); } catch (e) {} gl.uniform1f(motProg.uTW, M ? 1 : 0); if (M) { gl.uniform3fv(motProg.uTB, M); MOT_BG.gold = M; } else MOT_BG.gold = [0.45, 0.0, 0.05]; }   /* Gold stars 바탕도 색상 따라감 */
  if (motK === 'bolt') { let M = null; try { M = monoBg(); } catch (e) {} if (M) { const mx = Math.max(...M, 0.01); gl.uniform1f(motProg.uTW, 1); gl.uniform3fv(motProg.uTint, M.map((x) => x / mx)); gl.uniform3fv(motProg.uTB, M); MOT_BG.bolt = M; } }   /* Lightning도 Records처럼 색상(한 색)을 따라감 (형 2026-12-09) */   /* Lightning은 바탕색(버튼·사파리 막대 톤)도 같이 */   /* Ring·Dot EQ 점 = 기기 색 (밝기만 끝까지 올림) */
  if (motK === 'glow') { specStep(T); let M = null; try { M = monoBg(); } catch (e) {} gl.uniform1f(motProg.uTW, M ? 1 : 0); if (M) { const mx = Math.max(...M, 0.01); gl.uniform3fv(motProg.uTint, M.map((x) => Math.min(1, x / mx * 1.1))); gl.uniform3fv(motProg.uTB, M.map((x) => x * 0.35)); } MOT_BG.glow = M ? M.map((x) => x * 0.35) : [0.05, 0.02, 0.10]; gl.uniform1f(motProg.uG, specAmp); }   /* Glow: 색상 고르면 그 색 빛 띠(바탕은 어둡게), 재생 중이면 빛줄기가 높이 튐 */
  if (motK === 'wfall') { specStep(T); let M = null; try { M = monoBg(); } catch (e) {} gl.uniform1f(motProg.uTW, M ? 1 : 0); if (M) gl.uniform3fv(motProg.uTB, M); MOT_BG.wfall = M || [0.03, 0.05, 0.12]; gl.uniform1f(motProg.uG, specAmp); }   /* Waterfall: 바탕은 색상 따라감, 재생 중이면 봉우리가 높아짐 */
  if (motK === 'eq') { SPEC.n = 40; specStep(T); let M = null; try { M = monoBg(); } catch (e) {} gl.uniform1f(motProg.uTW, M ? 1 : 0); if (M) { const mx = Math.max(...M, 0.01); gl.uniform3fv(motProg.uTint, M.map((x) => x / mx)); gl.uniform3fv(motProg.uTB, M); } MOT_BG.eq = M ? M.map((x) => x * 0.35) : [0.018, 0.016, 0.02]; gl.uniform1fv(motProg.uB, specV); gl.uniform1fv(motProg.uP, specPk); gl.uniform1i(motProg.uBN, 40); }   /* Studio EQ: 색상 고르면 그 색, 아니면 호박색 */
  if (motK === 'spec') { specStep(T); const hx = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255); gl.uniform1fv(motProg.uB, specV); gl.uniform1i(motProg.uBN, Math.max(1, Math.min(64, SPEC.n | 0))); gl.uniform3fv(motProg.uC0, hx(SPEC.c0)); gl.uniform3fv(motProg.uC1, hx(SPEC.c1)); gl.uniform1f(motProg.uBW, Math.max(0.1, Math.min(1, SPEC.w))); gl.uniform1f(motProg.uG, Math.max(0, SPEC.glow)); }
  if (motK === 'sky') { if (!skyT0) skyT0 = T; const st = T - skyT0, S = skyNow(st), Wc = vp[2] / Dp, Hc = vp[3] / Dp; MOT_BG.sky = S.bot; gl.uniform3fv(motProg.uTop, S.top); gl.uniform3fv(motProg.uBot, S.bot); gl.uniform1f(motProg.uN, S.n);
    if (skyMet && (st - skyMet.t0) / skyMet.dur >= 1) skyMet = null; if (!skyMet && S.n > 0.75 && st > skyNext) { const d = 320 + Math.random() * 300, an = Math.PI - (0.45 + Math.random() * 0.3); skyMet = { x: Wc * (0.45 + Math.random() * 0.53), y: -10 + Math.random() * Hc * 0.18, dx: Math.cos(an) * d, dy: Math.sin(an) * d, len: 140 + Math.random() * 120, t0: st, dur: 0.9 + Math.random() * 0.5 }; skyNext = st + 4 + Math.random() * 5; }   /* 유성: 깊은 밤에만, 오른쪽 위 → 왼쪽 아래 */
    if (skyMet) { const q = (st - skyMet.t0) / skyMet.dur; gl.uniform4f(motProg.uM, skyMet.x + skyMet.dx * q, skyMet.y + skyMet.dy * q, skyMet.dx, skyMet.dy); gl.uniform2f(motProg.uML, Math.min(1, q * 3) * skyMet.len, q < 0.7 ? 1 : (1 - q) / 0.3); } else gl.uniform2f(motProg.uML, 0, 0); }
  gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.depthMask(false); gl.drawArrays(gl.TRIANGLES, 0, 3); if (jtx) { gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, pb7); gl.activeTexture(gl.TEXTURE6); } if (itx) { gl.bindTexture(gl.TEXTURE_2D, pb6); gl.activeTexture(pa6); }
  gl.depthMask(dm); for (const [c, v] of on) v ? gl.enable(c) : gl.disable(c); gl.useProgram(pr); gl.bindVertexArray(null); }
/* 제품 아래 바닥 그림자: 검정 20% (형 2026-12-04). 바탕을 칠한 직후, 기기보다 먼저 — 그 장면의 조명 그림자 지도를 바닥 높이에 떨어뜨림. 아이폰만, LINE 제외 */
/* 음반 더미 바닥 (형 2026-12-09 '어차피 3D니까 LP·CD·TAPE를 바탕 패턴으로, 각도 따라 같이 움직이게' → 같은 날 '겹친 일러스트 패턴 느낌으로'):
   기기 아래 바닥에 판(LP·7인치)·CD·카세트를 납작하게 빽빽이 겹쳐 깖 — 기기와 같은 카메라라 각도를 돌리면 같이 돎. 그림자·조명 없이 평평한 색 + 홈 선 + 테두리 선(일러스트).
   색은 지금 바탕색(=고른 색) 한 가지에서 짙게·옅게 다섯 톤만. 모양은 처음 한 번만 만들고 색만 매번 바뀜 */
var pileProg = null, pileGL = null;
function pileMesh(kind) {   /* kind: lp = 판만, cd = CD만, tape = 카세트만, mix = 섞음 (형 2026-12-09 '기기별로') */ let s = 20261209; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; const V = [];
  /* 꼭짓점: 위치3 + 재질(재질 + 10×톤) + 무늬좌표2(물건 반지름 기준, 세상 방향) */
  const put = (x, y, z, m, u, v) => V.push(x, y, z, m, u, v);
  const disc = (cx, cy, z, R, m, N) => { for (let i = 0; i < N; i++) { const a0 = i / N * 2 * Math.PI, a1 = (i + 1) / N * 2 * Math.PI;
      put(cx, cy, z, m, 0, 0); put(cx + R * Math.cos(a0), cy + R * Math.sin(a0), z, m, Math.cos(a0), Math.sin(a0)); put(cx + R * Math.cos(a1), cy + R * Math.sin(a1), z, m, Math.cos(a1), Math.sin(a1)); } };
  const rect = (cx, cy, z, w, h, ang, m) => { const c = Math.cos(ang), sn = Math.sin(ang), P = (x, y) => [cx + x * c - y * sn, cy + x * sn + y * c, z, m, x / w * 2, y / h * 2]; const A = P(-w / 2, -h / 2), B = P(w / 2, -h / 2), C = P(w / 2, h / 2), D = P(-w / 2, h / 2); for (const X of [A, B, C, A, C, D]) put(...X); };
  const items = [];
  const AREA = kind === 'cd' ? 4.2 : kind === 'tape' ? 2.6 : 2.6, CNT = kind === 'lp' ? 3000 : kind === 'cd' ? 6000 : kind === 'tape' ? 5000 : 3000, SC = (kind === 'cd' ? 2.0 : kind === 'tape' ? 1.5 : 1) * 2;   /* 형 2026-12-09: 세 기기 모두 원래의 2배, 빽빽이 겹치게 */   /* CD 화면은 카메라가 가까워 3.8배면 3장만 보임 → 2.4배 (형 2026-12-09 '3개다') */   /* 형 2026-12-09 '크기 2배 가까이, 빈 곳 안 보이게': 1.9배 + 빽빽이 */   /* CD 화면은 카메라가 가까워 더 넓게 깖 */   /* CD·카세트만 깔 땐 조금 크게 */
  for (let i = 0; i < CNT; i++) { const x = (rnd() * 2 - 1) * AREA, y = (rnd() * 2 - 1) * AREA; const k = rnd(); items.push({ x, y, k: kind === 'lp' ? (k < 0.68 ? 0 : 1) : kind === 'cd' ? 2 : kind === 'tape' ? 3 : k < 0.50 ? 0 : k < 0.72 ? 1 : k < 0.90 ? 2 : 3, t: ((r) => r < 0.8 ? Math.floor(r / 0.8 * 3) : 3 + Math.floor((r - 0.8) / 0.1))(rnd()) /* 형 2026-12-10 '밝은 판 절반으로': 밝은 톤(3·4) 40% → 20% */, t2: Math.floor(rnd() * 5), a: rnd() * 6.283 }); }
  let z = -0.16;   /* 바닥 한참 아래에서 차곡차곡 — 나중 것이 위 */
  for (const it of items) { z += 0.00005; const tone = it.t * 10, lt = it.t2 === it.t ? (it.t + 2) % 5 : it.t2;
    if (it.k === 0 || it.k === 1) { const R = (it.k === 0 ? 0.072 : 0.044) * SC; disc(it.x, it.y, z, R, 0 + tone + lt * 100, 48);   /* 형 '샘플처럼': 기기 판보다 훨씬 작게, 빽빽이 */ }   /* 판: 라벨 톤은 100 자리 */
    else if (it.k === 2) disc(it.x, it.y, z, 0.03 * SC, 2 + tone, 28);   /* CD */
    else { rect(it.x, it.y, z, 0.052 * SC, 0.033 * SC, it.a, 3 + tone); rect(it.x, it.y, z + 0.00001, 0.035 * SC, 0.0125 * SC, it.a, 4 + tone); rect(it.x + Math.cos(it.a + 1.5708) * 0.011 * SC, it.y + Math.sin(it.a + 1.5708) * 0.011 * SC, z + 0.00001, 0.046 * SC, 0.0058 * SC, it.a, 1 + ((it.t + 3) % 5) * 10); } }   /* 카세트: 몸통·창·라벨 */
  return new Float32Array(V); }
function pileBg(gl) { const R = renderer; if (!R || !R.cam || !R.cam.vp) return;
  if (pileGL !== gl) { pileProg = null; pileGL = gl; }
  if (!pileProg) { const mk = (t, src) => { const x = gl.createShader(t); gl.shaderSource(x, src); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
    const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in float aM; layout(location=2) in vec2 aU; uniform mat4 uVP; uniform float uS; uniform float uT; flat out int vM; flat out float vH; out vec2 vU; out vec3 vP;
void main() { vM = int(aM + 0.5); vU = aU; vP = aP; float id = floor((aP.z + 0.16) / 0.00005 + 0.5), hh = fract(sin(id * 12.9898) * 43758.5453); vH = hh;   /* 물건마다 번호(쌓은 순서) → 제각각 움직임 */
  vec3 q = aP + vec3(sin(uT * (0.55 + 0.45 * hh) + hh * 6.28), cos(uT * (0.48 + 0.4 * fract(hh * 7.0)) + hh * 9.0), 0.0) * 0.017; /* 형 12/11 '움직임 좀 더': 폭 1.7배·빠르기 1.6배 */   /* 형 2026-12-10 '조용하니 어색' → 하나하나 살랑살랑 떠다님 */
  gl_Position = uVP * vec4(q * uS, 1.0); }`));
    gl.attachShader(p, mk(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float; uniform vec3 uC; uniform float uT; flat in int vM; flat in float vH; in vec2 vU; in vec3 vP; out vec4 o;
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec3 pal(int i) { vec3 C = uC, L = max(C, vec3(0.06)); return i == 0 ? C * 0.22 + 0.015 : i == 1 ? L * 0.62 : i == 2 ? L * 1.0 : i == 3 ? mix(L, vec3(1.0, 0.97, 0.9), 0.18) * 1.15 : mix(L, vec3(1.0, 0.97, 0.9), 0.40); }   /* 같은 색의 다섯 톤: 거의 검정 → 밝은 색 — 형 2026-12-10 '색이 더 드러나게, 흰 느낌 줄이고' (크림 섞음 0.45·0.78 → 0.18·0.40) */
void main() { int m = vM % 10, t = (vM / 10) % 10, lt = vM / 100; float r = length(vU), a = atan(vU.y, vU.x); vec3 c = pal(t), dk = pal(0) * 0.7;
  if (m == 0) { float ar = a + uT * (0.8 + 0.9 * vH) * (vH > 0.5 ? 1.0 : -1.0), w = 0.5 + 0.5 * sin(ar * 3.0 + h2(vec2(float(vM), 1.0)) * 6.0);   /* 판이 천천히 돎(홈 무늬만 돌고 빛은 제자리) */
    float f = r * 20.0 + 0.10 * sin(ar * 5.0 + r * 9.0), fw = fwidth(f), g = fract(f), ln = smoothstep(0.55 - fw, 0.85 + fw, g) * (1.0 - smoothstep(0.25, 0.6, fw)); c *= 1.0 - 0.38 * mix(0.45, ln, 1.0 - smoothstep(0.25, 0.6, fw)) * (0.6 + 0.4 * w);   /* 멀어서 선이 촘촘하면 고르게 흐리게(물결무늬 방지) */   /* 홈 선: 손으로 그은 듯 살짝 흔들림 */
    float sh = smoothstep(0.80, 0.97, cos(a - 0.9)) + smoothstep(0.85, 0.98, cos(a + 2.2)) * 0.7; float f2 = r * 30.0, w2 = fwidth(f2); c = mix(c, pal(4), 0.55 * sh * mix(0.5, smoothstep(0.5 - w2, 0.5 + w2, fract(f2)), 1.0 - smoothstep(0.25, 0.6, w2)));   /* 빛 받은 결 두 갈래 */
    if (r < 0.36) { c = pal(lt); c *= 0.93 + 0.07 * h2(floor(vU * 40.0)); if (r > 0.34) c = dk; }   /* 라벨 + 테두리 */
    if (r < 0.045) c = pal(t == 0 ? 3 : 0);   /* 가운데 구멍 */
    if (r > 0.965) c = dk; }   /* 판 테두리 선 */
  else if (m == 2) { c = pal(max(t, 2)); float sh = smoothstep(0.6, 1.0, cos(2.0 * (a - 0.7))); c = mix(c, pal(4), 0.5 * sh) * (1.0 - 0.10 * step(0.6, fract(r * 20.0))); if (r < 0.28) c = pal(t == 4 ? 2 : 4) * 0.95; if (r < 0.125) c = dk; if (r > 0.955 || (r > 0.27 && r < 0.29)) c = dk; }   /* CD */
  else if (m == 3) { c = pal(t); vec2 q = abs(vU); if (max(q.x, q.y) > 0.95) c = dk; }   /* 카세트 몸통 */
  else if (m == 4) { c = dk; vec2 q = vU * vec2(1.0, 0.36); if (length(q - vec2(-0.6, 0.0)) < 0.30 || length(q - vec2(0.6, 0.0)) < 0.30) c = pal(4); }   /* 카세트 창 + 릴 */
  else if (m == 1) { c = pal(t); }
  c *= 0.94 + 0.06 * h2(floor(gl_FragCoord.xy * 0.5));   /* 인쇄 결 */
  o = vec4(c, 1.0); }`));
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const vao = gl.createVertexArray(), pa = gl.getParameter(gl.ARRAY_BUFFER_BINDING), pv = gl.getParameter(gl.VERTEX_ARRAY_BINDING); gl.bindVertexArray(vao); const buf = gl.createBuffer(), D = new Float32Array(6); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, D, gl.STATIC_DRAW);
    const S = 24; gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, S, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, S, 12); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, S, 16);
    gl.bindVertexArray(pv); gl.bindBuffer(gl.ARRAY_BUFFER, pa);
    pileProg = { p, vao, buf, n: 0, kind: '' }; for (const k of ['uVP', 'uC', 'uS', 'uT']) pileProg[k] = gl.getUniformLocation(p, k); }
  let dk = 'mix'; try { dk = deck === 'lp' ? 'lp' : deck === 'cd' ? 'cd' : deck === 'tape' ? 'tape' : 'mix'; } catch (e) {}
  if (pileProg.kind !== dk) { const pa = gl.getParameter(gl.ARRAY_BUFFER_BINDING), D = pileMesh(dk); gl.bindBuffer(gl.ARRAY_BUFFER, pileProg.buf); gl.bufferData(gl.ARRAY_BUFFER, D, gl.STATIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, pa); pileProg.n = D.length / 6; pileProg.kind = dk; }   /* LP 기기 = 판, CD = CD, TAPE = 카세트, 라디오·TV = 섞음 */
  const on = [gl.BLEND, gl.DEPTH_TEST, gl.CULL_FACE].map((c) => [c, gl.isEnabled(c)]), dm = gl.getParameter(gl.DEPTH_WRITEMASK), pr = gl.getParameter(gl.CURRENT_PROGRAM), pv = gl.getParameter(gl.VERTEX_ARRAY_BINDING), C = bgNow();
  gl.useProgram(pileProg.p); gl.bindVertexArray(pileProg.vao); gl.uniformMatrix4fv(pileProg.uVP, false, R.cam.vp); gl.uniform3f(pileProg.uC, C[0], C[1], C[2]); const E = R.cam.eye; gl.uniform1f(pileProg.uS, Math.hypot(E[0], E[1], E[2]) / 2.5); gl.uniform1f(pileProg.uT, (performance.now() / 1000) % 3600);   /* 기기마다 카메라 거리가 달라(CD는 가까움) 더미 크기를 카메라 거리에 맞춤 */
  gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.drawArrays(gl.TRIANGLES, 0, pileProg.n);   /* 깊이 안 씀: 그린 순서대로 겹침(나중 것이 위) — 기기는 그 위에 늘 그려짐 */
  gl.depthMask(dm); for (const [c, v] of on) v ? gl.enable(c) : gl.disable(c); gl.useProgram(pr); gl.bindVertexArray(pv); }
var floorSh, shProg;
function floorShadow(gl) { const R = renderer; if (!R || !R.cam || !R.lvp) return;
  if (!shProg) { const mk = (t, src) => { const x = gl.createShader(t); gl.shaderSource(x, src); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
    const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, `#version 300 es
uniform mat4 uVP; uniform float uZ; out vec3 vP;
void main() { vec2 q = vec2(gl_VertexID == 1 || gl_VertexID == 2 || gl_VertexID == 4 ? 1.0 : -1.0, gl_VertexID == 2 || gl_VertexID == 4 || gl_VertexID == 5 ? 1.0 : -1.0); vP = vec3(q * 1.2, uZ); gl_Position = uVP * vec4(vP, 1.0); }`));
    gl.attachShader(p, mk(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float; precision highp sampler2DShadow; uniform sampler2DShadow uS; uniform mat4 uL; uniform float uK; in vec3 vP; out vec4 o;
void main() { float a = 0.0; for (int i = 0; i < 32; i++) { float f = float(i) + 0.5, r = sqrt(f / 32.0) * 0.016, t = f * 2.39996; vec4 q = uL * vec4(vP + vec3(r * cos(t), r * sin(t), 0.0), 1.0); vec3 s = q.xyz / q.w * 0.5 + 0.5; a += s.x < 0.0 || s.x > 1.0 || s.y < 0.0 || s.y > 1.0 || s.z > 1.0 ? 0.0 : 1.0 - texture(uS, vec3(s.xy, s.z - 0.0009)); }
  o = vec4(0.0, 0.0, 0.0, mix(0.20, 0.55, uK) * a / 32.0); }   /* Records일 때 기기 바로 아래만 진하게 — 번짐은 그대로 (형 2026-12-09 '기기 아래만 어둡게') */`));
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); shProg = { p, vao: gl.createVertexArray() }; for (const n of ['uVP', 'uZ', 'uS', 'uL', 'uK']) shProg[n] = gl.getUniformLocation(p, n); }
  const on = [gl.BLEND, gl.DEPTH_TEST, gl.CULL_FACE].map((c) => [c, gl.isEnabled(c)]), dm = gl.getParameter(gl.DEPTH_WRITEMASK), pr = gl.getParameter(gl.CURRENT_PROGRAM), bf = [gl.BLEND_SRC_RGB, gl.BLEND_DST_RGB, gl.BLEND_SRC_ALPHA, gl.BLEND_DST_ALPHA].map((k) => gl.getParameter(k));
  gl.useProgram(shProg.p); gl.bindVertexArray(shProg.vao); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, R.tex.shadow); gl.uniform1i(shProg.uS, 3); gl.uniformMatrix4fv(shProg.uVP, false, R.cam.vp); gl.uniformMatrix4fv(shProg.uL, false, R.lvp); gl.uniform1f(shProg.uK, motK === 'pile' ? 1 : 0); gl.uniform1f(shProg.uZ, deck === 'lp' && model === 'vintage' ? -0.1125 : deck === 'lp' && model === 'compact' ? -0.110 : -0.08);
  gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.drawArrays(gl.TRIANGLES, 0, 6);
  gl.blendFuncSeparate(...bf); gl.depthMask(dm); for (const [c, v] of on) v ? gl.enable(c) : gl.disable(c); gl.useProgram(pr); gl.bindVertexArray(null); }
/* LINE: 기기 면 = 배경색 (형 2026-12-04). 선 그림은 짙은 회색(43/255) 면 + 흰 선이라, 한 장면을 다 그린 뒤 회색은 배경색·흰색은 흰색이 되게 화면 전체를 세 번 덧칠: 빼기 → 늘리기 → 스크린. 아이폰만 */
var lineGL, lineProg; var LINE_P = 43 / 255;
function linePost() { const gl = lineGL; lineGL = null; if (!gl || gl.isContextLost()) return; const C = bgNow();
  if (!lineProg) { const sh = (t, x) => { const q = gl.createShader(t); gl.shaderSource(q, x); gl.compileShader(q); return q; }; const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 v=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(v*2.0-1.0,0.0,1.0);}'));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision mediump float;uniform vec3 uC;out vec4 o;void main(){o=vec4(uC,1.0);}')); gl.linkProgram(p); lineProg = { p, u: gl.getUniformLocation(p, 'uC'), vao: gl.createVertexArray() }; }
  const dt = gl.isEnabled(gl.DEPTH_TEST), cf = gl.isEnabled(gl.CULL_FACE), st = gl.isEnabled(gl.SCISSOR_TEST), G = gl.canvas, K = LINE_P + 3 / 255, M = 1 / (0.92 - K) - 1;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, G.width, G.height); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.SCISSOR_TEST); gl.depthMask(false); gl.enable(gl.BLEND); gl.useProgram(lineProg.p); gl.bindVertexArray(lineProg.vao);
  const pass = (r, g, b, eq, sf, df) => { gl.blendEquation(eq); gl.blendFunc(sf, df); gl.uniform3f(lineProg.u, r, g, b); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  pass(K, K, K, gl.FUNC_REVERSE_SUBTRACT, gl.ONE, gl.ONE); pass(M, M, M, gl.FUNC_ADD, gl.DST_COLOR, gl.ONE); if (C[0] + C[1] + C[2] > 2.4) pass(C[0], C[1], C[2], gl.FUNC_ADD, gl.ONE_MINUS_DST_COLOR, gl.ZERO); else pass(C[0], C[1], C[2], gl.FUNC_ADD, gl.ONE, gl.ONE_MINUS_SRC_COLOR); /* 흰 배경: 검은 선 */
  gl.disable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ZERO); gl.depthMask(true); gl.bindVertexArray(null); if (dt) gl.enable(gl.DEPTH_TEST); if (cf) gl.enable(gl.CULL_FACE); if (st) gl.enable(gl.SCISSOR_TEST); }
if (PHONE && Q.get('rot') === '1') document.documentElement.classList.add('rot'); // 세로 고정 폰: 부모 창이 눕혀서 띄움 → 돌려서 닫을 수 없으니 × 보임
if (MINI && Q.get('lb') === '0') document.documentElement.classList.add('nolb'); // 노란 NOW PLAYING은 부모 창이 그림 (어두운 스킨에서도 노랗게)
const AP = () => { try { return parent !== window ? parent : null; } catch (e) { return null; } };
/* 내 컴퓨터 폴더 앨범 주소 (/api/*): 집 서버면 그대로, 공개 주소면 Connect (형 2026-12-05) */
const AB = () => (DEMO || AM || ATLAS || window.apHome ? O : window.apConnBase() || O);
const ABf = async () => (DEMO || AM || ATLAS || window.apHome ? O /* Apple Music: 앨범 정보는 이 페이지(am-shim)가 답함 — 중계소 주소로 가면 못 받던 것 (형 2026-12-07 아이폰 공개용) */ : window.apConnBase() || (await window.apConnFind()) || O);
const ABL = async () => (ATLAS || window.apHome ? O : window.apConnBase() || (await window.apConnFind()) || O); /* 내 파일 칸은 데모 화면에서도 Connect에 물음 (형 2026-12-05: 데모에서 내 파일 못 찾음) */
const abL = (u) => (u && u.startsWith('/api/') ? (ATLAS || window.apHome ? O : window.apConnBase() || O) + u : u);
const abU = (u) => (u && u.startsWith('/api/') ? AB() + u : u); /* Connect가 준 표지 주소 앞에 Connect 주소 */
/* 시험용 시간 기록 (형 2026-12-09 'Roon 3~4초 늦음'): 시험 앱(apLog 있을 때)에서만 기록, 웹·출시 앱에선 아무것도 안 함 */
const apT = (m) => { try { const h = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.apLog; if (h) h.postMessage('T ' + (Date.now() % 100000) + ' ' + m); } catch (e) {} };
const post = (u, b) => (apT('post> ' + u), fetch((u.startsWith('/rl/') ? RL + u.slice(3) : (u.startsWith('/api/') && !DEMO ? AB() : O) + u), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }).then((r) => r.json()).then((j) => (apT('post< ' + u + ' ' + JSON.stringify(j).slice(0, 80)), j)).catch(() => ({})));

const canvas = $('c');
let renderer;
try { renderer = new Renderer(canvas); } catch (e) { $('err').style.display = 'grid'; $('err').textContent = 'This browser does not support 3D (WebGL2).'; throw e; }
// 기계 고르기 (형 2026-11-29): LP 턴테이블 / CD 플레이어(위에서 넣는 탑로더, 판에 앨범 표지 인쇄) — 메인 칸(mini)은 늘 턴테이블
let cd = null; try { cd = new CdRenderer(renderer); } catch (e) { console.error(e); }
let cd2 = null; try { if (cd) cd2 = new Cd2Renderer(renderer, cd); } catch (e) { console.error(e); } /* CD 2: 원목 + 탑로딩 (형 2026-12-01) */
let cd3 = null; try { if (cd) cd3 = new Cd3Renderer(renderer, cd); } catch (e) { console.error(e); } /* CD 3: 휴대용 (형 2026-12-07) */ if (cd2) { cd2.KNOB_R = CD2.KNOB_R; cd2.BTN_W = CD2.BTN_W; }
let cdModel = (() => { try { const v = localStorage.getItem('alListenCdModel'); return v === '2' && cd2 ? 2 : v === '3' && cd3 ? 3 : 1; } catch (e) { return 1; } })();
const CDX = () => cdModel === 3 ? cd3 : cd2;   /* CD 2·3 (앞면 단추 + 뚜껑) 같은 조작 */
const cd2S = { open: false, l: 0 }; if (location.port === '8800') window.__cdS = cd2S; /* 시험 앱에서만: 뚜껑 확인용 */ const CD2ON = () => deck === 'cd' && ((cdModel === 2 && !!cd2) || (cdModel === 3 && !!cd3));
function setCdModel(v) { cdModel = v === 2 && cd2 ? 2 : v === 3 && cd3 ? 3 : 1; try { localStorage.setItem('alListenCdModel', String(cdModel)); } catch (e) {} try { cdFinish = cdFinOf(cdModel); } catch (e) {} /* 모델별 색 */ if (typeof skinDots === 'function') skinDots(); }
let tape = null; try { tape = new TapeRenderer(renderer); } catch (e) { console.error(e); } // 라디오 카세트 (형 2026-11-29)
let tape2 = null; try { if (tape && cd) { tape2 = new Tape2Renderer(renderer, tape, cd); tape.caseOf = tape2; } } catch (e) { console.error(e); } /* TAPE 2: 70년대 카세트 데크 (형 2026-12-02) */
let tape3 = null; try { if (tape && cd) tape3 = new Tape3Renderer(renderer, tape, cd); } catch (e) { console.error(e); } /* TAPE 3: 휴대용 카세트 (형 2026-12-07) */
let tapeModel = (() => { try { const v = localStorage.getItem('alListenTapeModel'); return v === '2' && tape2 ? 2 : 1; /* TAPE 3은 접어 둠 (형 2026-12-07) — 다시 켜려면 v === '3' && tape3 ? 3 도 받기 */ } catch (e) { return 1; } })();
/* 외부 재생(Roon·DAC) 바늘 (형 2026-12-06: 멈춰 있으니 허전) — 소리 크기를 잴 수 없어 음악처럼 오르내리는 값으로. 데모 음원은 그대로 실제 소리 크기 */
const vuFake = (() => { const t0 = performance.now(); let n = [0.5, 0.5], nt = 0; return () => { const t = (performance.now() - t0) / 1000; if (t > nt) { nt = t + 0.08 + Math.random() * 0.14; n = [Math.random(), Math.random()]; }
  const base = -7 + 3.5 * Math.sin(t * 0.21) + 2 * Math.sin(t * 0.53 + 1.3) + 1.2 * Math.sin(t * 1.7); return [0, 1].map((i) => Math.pow(10, (base + (n[i] - 0.5) * 5 + (i ? 0.8 * Math.sin(t * 0.9) : 0) - 22) / 20)); }; })();
const vuLv = () => (window.__demoLevel ? window.__demoLevel() : null);   /* 형 2026-12-07 '멈춰': 스트리밍(Apple Music·Roon)은 소리를 잴 수 없어 바늘을 쉬게 함 — 데모만 실제 소리. 다시 흉내로 움직이려면 뒤에 || (now && now.ok && now.state === 'playing' ? vuFake() : null) 붙이기 */
const tape2S = { off: false, vu: [0, 0] }; const T2ON = () => deck === 'tape' && tapeModel === 2 && !!tape2; const T3ON = () => deck === 'tape' && tapeModel === 3 && !!tape3;
const NO_TOP = () => deck === 'tv' || deck === 'radio' || deck === 'dab' || CD2ON() || T2ON() || T3ON();   /* 형 2026-12-07: 조작 단추가 앞면에만 있는 기기는 위에서 보면 재생할 수 없음 → TOP 안 띄움 (CD 2·TAPE 2·라디오 둘·TV) */
const NO_FRONT = () => deck === 'tv';   /* 형 2026-12-07: TV 1·2는 FRONT가 FREE와 겹침 → 안 띄움 */
setInterval(() => { const nt = NO_TOP(), nf = NO_FRONT(); document.documentElement.classList.toggle('notop', nt); document.documentElement.classList.toggle('nofront', nf); if ((nt && document.querySelector('#views button[data-v="top"].on')) || (nf && document.querySelector('#views button[data-v="front"].on'))) setView('free'); }, 400);   /* TOP 보던 중 그런 기기로 바꾸면 FREE로 (데스크탑·아이폰 둘 다) */
function setTapeModel(v) { tapeModel = v === 2 && tape2 ? 2 : v === 3 && tape3 ? 3 : 1; try { localStorage.setItem('alListenTapeModel', String(tapeModel)); } catch (e) {} }
let radio = null, tuner = null, dab = null, tvR = null; /* 앤틱 TV (형 2026-11-30) */ if (DEMO) { /* 라디오: 방송국 버튼으로만 (형 2026-11-30) */ try { radio = new RadioRenderer(renderer); tuner = new Tuner(); window.__radio = tuner; } catch (e) { console.error(e); } try { dab = new DabRenderer(renderer); } catch (e) { console.error(e); } try { tvR = new TvRenderer(renderer); } catch (e) { console.error(e); } } /* 디지털 라디오 (형 2026-11-30) */
let tv1R = tvR, tv2R = null; try { if (tvR && cd) tv2R = new Tv2Renderer(renderer, cd, radio); } catch (e) { console.error(e); } /* TV 2: 레트로 느낌 요즘 TV (형 2026-12-02) */
let tvModel = (() => { try { return localStorage.getItem('alListenTvModel') === '2' && tv2R ? 2 : 1; } catch (e) { return 1; } })(); if (tvModel === 2) tvR = tv2R;
function setTvModel(v) { tvModel = v === 2 && tv2R ? 2 : 1; tvR = tvModel === 2 ? tv2R : tv1R; if (tvR) tvR._clip = null; try { localStorage.setItem('alListenTvModel', String(tvModel)); } catch (e) {} }
const RAD = () => (deck === 'radio' && radio) || (deck === 'dab' && dab); /* 라디오 두 대: 같은 방송 엔진·목록 */ /* 탁상 라디오 (형 2026-11-30: TAPE 다음 RADIO, 데모에 먼저) */
let deck = (() => { const q = Q.get('deck'); if (q === 'cd' || q === 'lp' || q === 'tape' || q === 'radio' || q === 'dab' || q === 'tv') return q; if (q) return 'lp'; try { { const v = localStorage.getItem('alListenDeck'); return v === 'cd' || v === 'tape' || v === 'radio' || v === 'dab' || v === 'tv' ? v : 'lp'; } } catch (e) { return 'lp'; } })();
if (MINI || !cd || (deck === 'tape' && !tape) || (deck === 'radio' && !radio) || (deck === 'dab' && !dab) || (deck === 'tv' && !tvR)) deck = 'lp';
// 턴테이블 모델 (형 2026-11-29): modern = 지금 것, vintage = 빈티지 아이들러(나무 받침대·크림 상판)
/* 형 2026-12-11: 12/10 판이 투명을 모든 LP 모델에 저장해 버린 것 한 번 정리 — 지금 보던 모델의 색만 두고 나머지 모델의 '투명'은 지움(맨 앞 색으로) */
try { if (!localStorage.getItem('apClrFix1211')) { localStorage.setItem('apClrFix1211', '1'); const cur = localStorage.getItem('alListenModel') || 'modern', K = { modern: 'alListenSkin', vintage: 'alListenVWood', dj: 'alListenDjFin', compact: 'alListenCpFin' }; for (const [m, k] of Object.entries(K)) if (m !== cur && localStorage.getItem(k) === 'clear') localStorage.removeItem(k); } } catch (e) {}
/* 형 12/11 '저번에도 LP1만 투명': 위 정리는 그때 보던 모델(LP1)의 투명을 남겨 둠 — 12/10 버그로 남은 투명을 네 모델 모두 한 번 더 지움(맨 앞 색으로) */ try { if (!localStorage.getItem('apClrFix1211b')) { localStorage.setItem('apClrFix1211b', '1'); for (const k of ['alListenSkin', 'alListenVWood', 'alListenDjFin', 'alListenCpFin']) if (localStorage.getItem(k) === 'clear') localStorage.removeItem(k); } } catch (e) {}
let model = (() => { if (MINI) return 'modern'; try { const v = localStorage.getItem('alListenModel'); return v === 'vintage' || v === 'dj' || v === 'compact' ? v : 'modern'; } catch (e) { return 'modern'; } })();
function clearOf(m) { return m === 'vintage' ? vwood === 'clear' : m === 'dj' ? djFin === 'clear' : m === 'compact' ? cpFin === 'clear' : skin === 'clear'; }   /* 그 LP 모델이 투명인지 */
function setModel(v) { let wasClr = false; try { wasClr = clearOf(model); } catch (e) {} model = v === 'vintage' || v === 'dj' || v === 'compact' ? v : 'modern';
  /* 형 2026-12-11 '기종 바꿀 때마다 투명이 선택됨': 투명을 다른 LP 모델로 옮기던 것 뺌 — 모델마다 자기 색, 처음은 맨 앞 색. 되살리려면 backups/listen.before-noclrprop-1211.js */ /* LP 4 = 작은 상자형 (형 2026-12-09) */ /* LP 3 = DJ (형 2026-12-07) */ try { localStorage.setItem('alListenModel', model); } catch (e) {} if (typeof skinDots === 'function') skinDots(); }

// 고정 보기 (형 2026-11-28: 곡 찾기는 위에서 본 게 정확) — TOP / 오른쪽 45° / 왼쪽 45°
// k = 거리(작을수록 크게), y = 화면 위로 올림 — 형 2026-11-28 캡처 크기·위치로 고정
const VIEWS = { top: { az: 0, el: 1.55, k: 0.651, y: 0.07 }, r45: { az: -0.785, el: 0.62, k: 0.64, y: 0.12 }, l45: { az: 0.785, el: 0.62, k: 0.688, y: 0.13 }, front: { az: 0, el: 0.74, k: 0.67, y: 0.10 }, phone: { az: 0, el: 0.74, k: 0.8, y: 0.04 }, ph_top: { az: 0, el: 1.55, k: 0.86, y: -0.02 }, ph_r45: { az: -0.785, el: 0.62, k: 1.06, y: 0.07 }, ph_l45: { az: 0.785, el: 0.62, k: 1.02, y: 0.03 }, mini: { az: -0.35, el: 0.55, k: 0.6, y: 0.1 }, tv_front: { az: 0, el: 0.04, k: 0.67, y: 0.10 }, /* FRONT: 지평선이 TV 한가운데 (형 2026-11-30) */ tv_r45: { az: -0.42, el: 0.30, k: 0.67, y: 0.10 }, tv_l45: { az: 0.42, el: 0.30, k: 0.67, y: 0.10 }, /* TV 고정 각도 (형 2026-11-30 캡처 셋) */ miniTop: { az: 0.5, el: 1.5, k: 0.36, y: 0.0 }, miniSide: { az: 0, el: 0.26, k: 0.58, y: 0.02 } }, FREE = { k: 0.67, y: 0.10 } /* FREE 시작 = FRONT와 같은 자리 (형 2026-11-30) */; let freeK = 1; // FREE에서만 휠·손가락 확대, 오른쪽 버튼(또는 Shift)으로 끌면 이동 (형 2026-11-28: 재미로)
const TV2L = () => typeof tvModel !== 'undefined' && tvModel === 2 && PHONE && innerWidth > innerHeight;
const TV_FREE = { get az() { return typeof tvModel !== 'undefined' && tvModel === 2 ? -0.04 : 0; }, el: 0.02 }; /* TV 2는 몸체가 살짝 돌아가 있어 아이폰 저장값(az -0.04)처럼 반대로 돌려 정면 (형 2026-12-08 'TV2도 기울어져 있음') */ /* TV FREE 시작: 정면 (형 2026-12-08 '기울어져 있어 정면으로', 아이폰 저장값과 같은 높이 — 옛 el 0.16 윗면 살짝) — VIEWS 밖에 둠: tv_ 이름이면 고정 각도로 잘못 잡혀 크기 계산이 깨짐 */
const VSAVED = (() => { try { const v = localStorage.getItem('alListenView'); return ['front', 'top', 'r45', 'l45'].includes(v) ? v : ''; } catch (e) { return ''; } })(); /* 형 2026-11-30: 기본은 FREE(시작은 FRONT 자리), 고정 각도에서 닫았으면 그 각도로 열기 */
let view = VSAVED && PHONE ? (VSAVED === 'front' ? 'phone' : 'ph_' + VSAVED) : '', camT = null; /* 데스크탑은 늘 FREE로 시작 (형 2026-12-04: FREE = 홈 화면) */
const AZ0 = (VIEWS[view] || (PHONE ? VIEWS.phone : VIEWS.front)).az, EL0 = (VIEWS[view] || (PHONE ? VIEWS.phone : VIEWS.front)).el;
const restA = () => model === 'vintage' ? ALPHA_REST : ALPHA_REST_M; /* 스타일 1은 세로 거치 */
const S = { pan: [0, 0], az: AZ0, el: EL0, zoom: 0, zoomT: 0, thp: 0, al: ALPHA_REST, zt: 5e-3, motor: false }; if (location.port === '8800') window.__S = S; if (location.port === '8800') window.__dbg = () => ({ parked, hold, power, lastState, mine: mine(), w: where(), endSeen, contOn, at: album && album.title, al: album, ak: album && album.key, nl3: now && now.line3, ns: now && now.site }); /* 시험 앱에서만: 바늘 상태 확인 */ if (location.port === '8800') window.__phEdit = (...a) => phEdit(...a); /* 시험 앱에서만: 카메라 확인용 */
let power = false; // START/STOP 버튼 = 모터 (형 2026-11-28): 켜면 판이 돌고, 끄면 천천히 멈춤 · 바늘이 판 위면 소리도 멈췄다가 다시 켜면 이어서
let now = null, nowAt = 0, album = null, rec = null, drag = null, hold = null, parked = false, lastState = ''; // parked: 바늘을 거치대에 올려 둠 // hold: 놓은 자리에 바늘을 붙잡아 둠 — 고른 곡이 실제로 나올 때까지

// ---------- album: who, which tracks, how long ----------
async function loadAlbum(id, title) {
  if (ATLAS || NOWM || RPEND) { // Atlas: 부모 창이 지금 상세창의 음반 정보를 줌 (메인 칸·now 모드는 지금 Roon에서 나오는 음반)
    let a = null;
    if (RPEND) { const p = rpInfo(); if (p && /\/favorites\/play$/.test(String(p.u || ''))) post(String(p.u).replace(/play$/, 'prep'), p.b); /* 형 2026-12-09: 판을 올리는 순간 Connect가 Roon에서 미리 찾아 둠 → 바늘 올리면 바로 (옛 Connect는 모르는 주소라 그냥 무시) */ a = p ? { kind: 'roon', title: p.title, roonAlbum: p.title, query: p.title, roonArtist: p.artist || '', artist: p.artist || '', cover: p.cover || '', tracks: [], pend: { u: p.u, b: p.b } } : null; } /* 올려 둔 Roon 앨범: 곡 목록만 받아 옴, 재생은 안 함 */
    else if (NOWM) { let n = null; try { n = await fetch(RL + '/now', { cache: 'no-store' }).then((r) => r.json()); } catch (e) {}
      if (n && n.ok && n.line3) { a = { kind: n.dac ? 'nas' : 'roon', title: n.line3, roonAlbum: n.line3, artist: String(n.line2 || '').split(' / ')[0], cover: n.image ? RL + '/img?key=' + n.image + '&s=600' : '', tracks: [] };
        if (PUB) a.tracks = (await pubTracks(n.line3)).map((t) => ({ title: t.title, secs: t.d }));
        else if (!n.dac) { try { const d = await fetch(RL + '/tracks', { cache: 'no-store' }).then((r) => r.json()); if (d && d.ok) a.tracks = (d.tracks || []).map((t) => ({ title: String(t.title || '').replace(/^\s*(?:\d+-)?\d+\.\s*/, ''), secs: 0 })); } catch (e) {} } }
      a = a || { title: '', tracks: [] }; if (PUB && a.tracks) a.tracks = a.tracks.map((t) => ({ title: t.title, secs: t.secs || t.d || 0 })); }
    else { try { a = AP() && AP().atlasListenInfo && AP().atlasListenInfo(); } catch (e) {} }
    a = a || { title: title || '', artist: '', tracks: [] };
    let tracks = (a.tracks || []).map((t) => ({ title: t.title || '', d: Number(t.secs) || 0 }));
    if (!tracks.length && PUB) tracks = await pubTracks(a.title);
    if (!tracks.length && !PUB && (a.query || a.title)) { // 코부즈(6개 카테고리): Roon에서 곡 목록만 받아 옴 (길이는 몰라서 고르게)
      try { const d = await fetch(RL + '/tracks?album=' + encodeURIComponent(a.roonAlbum || a.query || a.title) + '&artist=' + encodeURIComponent(a.roonArtist || ''), { cache: 'no-store' }).then((r) => r.json());
        if (d && d.ok) { tracks = (d.tracks || []).map((t) => ({ title: String(t.title || '').replace(/^\s*(?:\d+-)?\d+\.\s*/, ''), d: 0 })); if (d.album) a.roonAlbum = d.album; } } catch (e) {}
    }
    const rk = String(a.key || ''); /* 상세창 음반 열쇠 (예: roonfav:앨범명) — Roon 재생 정보 site.key와 맞춰 봄 (형 2026-11-29: 재생 중인데 판이 안 돌던 것) */
    return { pend: a.pend || null, id: a.id || '', kind: a.kind || '', key: rk, title: a.title || '', roonAlbum: a.roonAlbum || (rk.startsWith('roonfav:') ? rk.slice(8) : ''), artist: a.artist || '', cover: a.cover || '', year: a.year || '', format: a.format || '', tracks };
  }
  let a = null;
  if (id) { try { a = await fetch((await ABf()) + '/api/album/' + encodeURIComponent(id)).then((r) => r.json()); if (a && a.cover) a.cover = abU(a.cover); } catch (e) {} }
  if ((!a || !a.tracks) && title) {
    try { const all = (await fetch(O + '/api/albums').then((r) => r.json())).albums || []; const hit = all.find((x) => norm(x.title) === norm(title));
      if (hit) a = await fetch(O + '/api/album/' + encodeURIComponent(hit.id)).then((r) => r.json()); } catch (e) {}
  }
  if (!a) a = { id: id || '', title: title || '', artist: '', tracks: [] };
  return { id: a.id || id, title: a.title || title || '', artist: a.artist || '', cover: a.cover || '', year: a.year || '', format: a.format || '', tracks: (a.tracks || []).map((t) => ({ title: t.title || '', d: Number(t.secs) || 0 })) };
}
// Roon's own titles for the playing album (to know which track is on), kept by album name
const RLT = {};
async function roonTracks(name) {
  const k = norm(name); if (RLT[k] !== undefined) return RLT[k]; RLT[k] = null;
  if (PUB) return null; /* 공개용 연결 프로그램(8795)엔 /tracks 가 없음 → 부르면 404만 남음 (2026-12-06). 연결 프로그램에 생기면 이 줄을 뺄 것 */
  try { const d = await fetch(RL + '/tracks', { cache: 'no-store' }).then((r) => r.json()); if (d && d.ok && norm(d.album) !== k) { setTimeout(() => { if (RLT[k] === null) delete RLT[k]; }, 3000); } /* 아직 다른 앨범을 알려 주면 '없음'으로 굳히지 말고 3초 뒤 다시 (형 12/10 바늘이 1악장에) */ if (d && d.ok && norm(d.album) === k) RLT[k] = { album: d.album, artist: d.artist, titles: (d.tracks || []).map((t) => norm(String(t.title).replace(/^\s*(?:\d+-)?\d+\.\s*/, ''))) }; } catch (e) {}
  return RLT[k];
}

/* LP A·B면 (형 2026-12-09): 설정 'LP 곡 목록 = A·B면'이면 앨범을 길이 반씩 두 면으로 — 곡 중간은 안 자르고 시간상 가운데에 가장 가까운 곡 사이에서.
   판에는 지금 면의 곡만 새겨지고, A면이 끝나면 바늘이 거치대로 → 판이 들려 뒤집힘 → B면 첫 곡에 바늘. LP에만. 되돌리기 = 설정에서 '원래대로' */
let lpSide = 0, sideAt = 0, flip = null, sideMis = 0, flipEnd = -1e9;
const SIDES = () => { try { return localStorage.getItem('apSides') === 'ab'; } catch (e) { return false; } };
const sideK = (T) => { const n = (T || []).length; if (n < 2) return 0; const kn = T.filter((t) => t.d > 0), avg = kn.length ? kn.reduce((x, t) => x + t.d, 0) / kn.length : 240, D = T.map((t) => t.d || avg), tot = D.reduce((x, d) => x + d, 0); if (tot <= 1800) return 0; /* 형 2026-12-09: 30분 이내 앨범은 안 나눔 (한 면) */
  const W = T.map((t) => { const x = String(t.title || ''), j = x.indexOf(': '); return j > 0 ? x.slice(0, j).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '') : '#' + x; }) /* 형 2026-12-10 '4악장이 B면': 'No. 2'와 'No.2'처럼 띄어쓰기·점만 다른 같은 작품도 같게 */, ok = (k) => W[k - 1] !== W[k]; /* 형 2026-12-09 '3·4악장이 이어지는 곡인데 끊김': 'Sonata …: III. Adagio'처럼 같은 작품의 악장 사이에선 안 나눔 — 앨범이 한 작품뿐이면 그때만 악장 사이에서 */
  const pick = (only) => { let c = 0, best = 0, bd = 1e9; for (let k = 1; k < n; k++) { c += D[k - 1]; if (only && !ok(k)) continue; const e = Math.abs(c - tot / 2); if (e < bd) { bd = e; best = k; } } return best; };
  return pick(true) || pick(false); };
const sideOn = () => SIDES() && deck === 'lp' && !!album && sideK(album.tracks) > 0;
const sideList = () => SIDES() && (deck === 'lp' || deck === 'tape') && !!album && sideK(album.tracks) > 0; /* 형 2026-12-09 'TAPE도 AB 있고 CD는 없어': 목록 A1·B1·카세트 라벨 글자는 TAPE에도, 판 뒤집기는 LP만 */
const sideOf = (i) => (sideOn() && i >= sideK(album.tracks) ? 1 : 0);
const sideKey = () => (sideOn() ? 's' + lpSide : sideList() ? 't' : 'x');
const tno = (i) => { const k = sideList() ? sideK(album.tracks) : 0; return k ? (i < k ? 'A' + (i + 1) : 'B' + (i - k + 1)) : String(i + 1).padStart(2, '0'); };
function buildSide() { const T = album ? album.tracks : [], k = sideOn() ? sideK(T) : 0, lo = k && lpSide ? k : 0, hi = k && !lpSide ? k : T.length, b = makeRecord(T.slice(lo, hi)); setSide(k ? (lpSide ? 'B' : 'A') : ''); /* 라벨 글자: 다음 setRecord 때 새로 그림 */ b.off = lo; b.key = sideKey(); return b; }
function listFill() { const a = album; if (!a) return; const k = sideList() ? sideK(a.tracks) : 0;
  hud.lci = null; $('list').innerHTML = a.tracks.map((t, i) => (k && (i === 0 || i === k) ? '<div class="side-h">SIDE ' + (i ? 'B' : 'A') + '</div>' : '') + '<button data-i="' + i + '"><i>' + tno(i) + '</i><span>' + String(t.title).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])) + '</span></button>').join('');
  buildStrip(a); }
function sideSync() { if (!rec || !album || flip || rec.key === sideKey()) return; rec = buildSide(); renderer.setRecord(rec.rec, rec.vis); listFill(); }   /* 설정·기기가 바뀌면 판·목록 다시 */
const TAP_PLAY = false; /* 형 2026-12-09 '판 아무 데나 누르면 바늘이 와서 재생 — 어색': 재생은 바늘을 들어 놓을 때만. 되살리기 = true */
function startFlip(side, idx, quiet) { if (cue && cue.raf) cancelAnimationFrame(cue.raf); cue = null; liftNeedle(); parked = true; power = false; flip = { t0: performance.now(), side, idx, swapped: false, quiet: !!quiet }; } /* quiet: 라벨 눌러 손으로 뒤집기 — 뒤집기만 하고 바늘은 거치대에 (테이프처럼) */
/* 뒤집기 시간표 (ms): 0~1500 바늘 거치대로·판 멈춤 → 1500~2100 들어 올림 → 2100~3300 뒤집기(가운데서 면 바꿈) → 3300~3900 내려놓음 → 바늘이 그 면 첫 곡으로 */
function flipSt() { if (!flip) return { up: 0, ang: 0 }; const t = performance.now() - flip.t0, io = (u) => { u = Math.max(0, Math.min(1, u)); return u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2; }, H = 0.17;
  const r = io((t - 2100) / 1200), ang = r * Math.PI;
  if (r >= 0.5 && !flip.swapped) { flip.swapped = true; lpSide = flip.side; rec = buildSide(); renderer.setRecord(rec.rec, rec.vis); listFill(); }
  const up = t < 1500 ? 0 : t < 2100 ? H * io((t - 1500) / 600) : t < 3300 ? H : H * (1 - io((t - 3300) / 600));
  if (t >= 3900) { const f = flip; flip = null; flipEnd = performance.now(); if (f.quiet) return { up: 0, ang: 0 }; parked = false; power = true; const i = Math.max(rec.off || 0, Math.min(f.idx, (rec.off || 0) + rec.tr.length - 1)), tr = rec.tr[i - (rec.off || 0)]; if (tr) cueTo(grooveRadius(rec.rec.rTab, tr.theta0 + 0.5), i); return { up: 0, ang: 0 }; }
  return { up, ang: ang < Math.PI / 2 ? ang : ang - Math.PI }; }
// ---------- the record: grooves laid out from the track list ----------
function makeRecord(tracks) {
  const n = Math.max(1, tracks.length), known = tracks.filter((t) => t.d > 0), avg = known.length ? known.reduce((s, t) => s + t.d, 0) / known.length : 240;
  const durs = (tracks.length ? tracks : [{ d: 240 }]).map((t) => t.d || avg), total = durs.reduce((s, d) => s + d, 0);
  const PR = 640, GAP = 3, GP = 3.2;                                   // programme revolutions, gap revolutions, gap pitch factor
  const revs = durs.map((d) => Math.max(12, d / total * PR)), gapRevs = (n - 1) * GAP;
  const pitch = (R_PROGRAM - R_PROGRAM_MIN) / (revs.reduce((s, r) => s + r, 0) + gapRevs * GP);
  const segs = [{ revs: 3, dr: (R_LEADIN - R_PROGRAM) / 3, kind: 'in' }];
  revs.forEach((r, i) => { segs.push({ revs: r, dr: pitch, kind: 'm', i }); if (i < n - 1) segs.push({ revs: GAP, dr: pitch * GP, kind: 'gap' }); });
  segs.push({ revs: 4, dr: (R_PROGRAM_MIN - R_LOCK) / 4, kind: 'out' }, { revs: 1.2, dr: 0, kind: 'lock' });
  const rTab = [], tr = [], vis = []; let r = R_LEADIN, rev = 0;
  for (const s of segs) {
    const k = Math.round(s.revs * TAB_PER_REV), th0 = rev * TAU;
    for (let j = 0; j < k; j++) { rTab.push(r); r -= s.dr / TAB_PER_REV; }
    rev += k / TAB_PER_REV;
    if (s.kind === 'm') tr[s.i] = { theta0: th0, theta1: rev * TAU };
    for (let q = Math.floor(th0 / TAU); q < Math.ceil(rev); q++) vis[q] = s.kind;
  }
  rTab.push(r);
  const cols = 256, rows = Math.ceil(rev) + 1, data = new Uint8Array(rows * cols);
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let q = 0; q < rows; q++) {
    const kind = vis[q] || 'out', base = kind === 'm' ? 110 + 70 * (0.5 + 0.5 * Math.sin(q / 23) * Math.sin(q / 7.3)) : kind === 'gap' ? 4 : 10;
    for (let c = 0; c < cols; c++) data[q * cols + c] = Math.max(0, Math.min(255, base + (kind === 'm' ? (rnd() - 0.5) * 70 : 0)));
  }
  const thetaEnd = (rTab.length - 1) * TAU / TAB_PER_REV;
  return { rec: { rTab: Float64Array.from(rTab), thetaEnd, warp: [], ecc: [0, 0], scratches: [], condition: { dust: 0.12 }, tracks: tracks.map((t) => ({ title: t.title })) }, vis: { data, cols, rows }, tr };
}
/* 곡 길이 채우기 (형 2026-12-09 '모든 악장이 곡 길이와 상관없이 일정'): Roon이 주는 곡 목록엔 길이가 없음 → Apple Music 공개 카탈로그에서
   같은 앨범(곡 수가 같은 것)을 찾아 길이만 빌려 옴. 판 홈 폭·A·B면 나누기에만 씀. 못 찾으면 예전처럼 같은 폭 */
async function catDur(a) { const T = a.tracks || [], n = T.length; if (n < 2 || T.some((t) => t.d > 0) || !a.title) return null;
  const ck = 'apDur:' + norm(a.title) + ':' + n; try { const c = JSON.parse(localStorage.getItem(ck) || 'null'); if (c && c.length === n) return c; } catch (e) {}
  try { const tk = (await fetch(new URL('./am-token.json', import.meta.url).href).then((r) => r.json())).token, H = { headers: { Authorization: 'Bearer ' + tk } }, sf = ((navigator.language || '').split('-')[1] || 'us').toLowerCase(), A = 'https://api.music.apple.com/v1/catalog/' + sf;
    const term = (a.title + ' ' + String(a.artist || '').split(/[\/,]/)[0]).slice(0, 120), r = await fetch(A + '/search?types=albums&limit=10&term=' + encodeURIComponent(term), H).then((x) => x.json());
    const L = ((((r || {}).results || {}).albums || {}).data || []).filter((x) => (x.attributes || {}).trackCount === n); L.sort((x, y) => (norm(y.attributes.name) === norm(a.title)) - (norm(x.attributes.name) === norm(a.title)));
    for (const x of L.slice(0, 3)) { const d = await fetch(A + '/albums/' + x.id, H).then((q) => q.json()); const tr = ((((((d || {}).data || [])[0] || {}).relationships || {}).tracks || {}).data || []).filter((t) => t.type === 'songs');
      if (tr.length === n) { const D = tr.map((t) => Math.round(((t.attributes || {}).durationInMillis || 0) / 1000)); if (D.every((v) => v > 0)) { try { localStorage.setItem(ck, JSON.stringify(D)); } catch (e) {} return D; } } }
  } catch (e) {} return null; }
async function useAlbum(a) {
  album = a; window.__apAlbum = a; /* 내 앨범이 지금 앨범 정보를 읽음 */ lpSide = 0; sideAt = performance.now(); flip = null; const built = buildSide(); rec = built; if (!DEMO && !AM) catDur(a).then((D) => { if (!D || album !== a || flip) return; a.tracks.forEach((t, i) => { t.d = D[i]; }); const w = where(); lpSide = w ? sideOf(w.idx) : 0; rec = buildSide(); renderer.setRecord(rec.rec, rec.vis); listFill(); }); setLabelInfo(a); try { const u = a.cover || ''; document.documentElement.style.setProperty('--lbcv', u ? 'url("' + u.replace(/"/g, '%22') + '")' : 'none'); } catch (e) {} /* 옛 라벨에 쓸 앨범 이름·연주자, 라벨 고르기의 '앨범 표지' 점 */
  const img = new Image(); img.crossOrigin = 'anonymous';
  img.onload = () => { window.__apCv = (window.__apCv || 0) + 1; window.__apCvAt = Date.now(); /* 위젯 그림: 라벨에 표지가 붙은 뒤 다시 찍게 */ setCover(img); renderer.setJacket(img); renderer.setRecord(rec.rec, rec.vis); if (cd) cd.setCover(img, a.title || '', a.artist || '', (a.tracks || []).map((t) => t.title || '')); if (tape) tape.setCover(img, a.title || '', a.artist || ''); };
  img.onerror = () => { window.__apCv = (window.__apCv || 0) + 1; window.__apCvAt = Date.now(); setCover(null); renderer.setJacket(null); renderer.setRecord(rec.rec, rec.vis); if (cd) cd.setCover(null, a.title || '', a.artist || '', (a.tracks || []).map((t) => t.title || '')); if (tape) tape.setCover(null, a.title || '', a.artist || ''); };
  const cv = a.cover || '', far = ATLAS && /^https:/i.test(cv); // http 주소(8792·8794 자체 표지)는 그대로 // Atlas: 바깥 사이트 표지는 8794 중계로 (라벨에 그리려면)
  img.src = far ? RL + '/cover?u=' + encodeURIComponent(cv) : ((ATLAS || AM || /\/img\?key=/.test(cv)) && cv ? cv + (cv.includes('?') ? '&' : '?') + 'lp=1' : cv); /* Roon 표지(Connect)도 라벨용 주소를 따로 — 왼쪽 표지가 허락 표시 없이 먼저 받아 둔 것을 쓰면 막힘 (형 2026-12-05) */ // 상세창이 CORS 없이 받아 둔 같은 그림(캐시)을 피하려고 주소를 살짝 바꿈 if (!cv) img.onerror();
  renderer.setRecord(rec.rec, rec.vis);
  $('h-al').textContent = a.artist || ''; $('h-tt').textContent = a.title || ''; $('i-cv').src = a.cover || '';
  if (DEMO) window.alSetCover = (url) => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => { setCover(im); renderer.setJacket(im); renderer.setRecord(rec.rec, rec.vis); if (cd) cd.setCover(im, a.title || '', a.artist || '', (a.tracks || []).map((t) => t.title || '')); if (tape) tape.setCover(im, a.title || '', a.artist || ''); $('i-cv').src = url; }; im.src = url; }; /* 데모 컴필레이션: 곡마다 자기 음반 표지로 (형 2026-11-29) */
  const tot = a.tracks.reduce((s, t) => s + (t.d || 0), 0);
  $('i-meta').innerHTML = [a.year ? a.year : '', a.tracks.length ? a.tracks.length + ' tracks' + (tot ? ' · ' + fmt(tot) : '') : '', (() => { const sn = AM ? '' : DEMO ? 'Demo' : (a.kind === 'roon' || a.pend) ? 'Roon' : ''; return sn ? '<span class="src-en">' + sn + '</span>' + (a.format ? ' · ' + a.format : '') : String(a.format || '').replace(/^Apple Music/, '<span class="src-en">Apple Music</span>'); })()].filter(Boolean).join('<br>');   /* 형 2026-12-08: 데스크탑도 음질 줄 앞에 출처 'Roon · FLAC 24/96' */
  listFill();
}

// ---------- playback state from Roon ----------
let alias = '', aliasWait = null, endSeen = 0, contOn = false, contAt = 0, contBusy = false; /* contOn: 앨범이 끝나 같은 서비스의 비슷한 곡으로 이어 트는 중 (형 2026-12-08) */
const CONT = () => { try { return localStorage.getItem('apAfter') !== 'stop'; } catch (e) { return true; } }; /* 설정 '앨범이 끝나면' — 기본 이어 듣기 */
/* 이어 듣는 곡의 앨범: 데모는 다음 데모 앨범 전체, Apple·Roon은 지금 곡 한 곡짜리 (곡마다 그 곡 앨범 그림으로 — 형 2026-12-08) */
const contAlbum = () => DEMO ? loadAlbum('demo', '') : AM ? loadAlbum('am-' + String(new URL(location.href).searchParams.get('id') || '').replace(/^am-/, ''), '').then((a) => (a && a.tracks && a.tracks.length ? Object.assign(a, { kind: 'apple' }) : null)) /* 형 2026-12-09: Apple은 비슷한 '앨범' 전체 — am-shim이 주소의 id를 새 앨범으로 바꿔 둠 */ : Promise.resolve({ kind: AM ? 'apple' : 'roon', cont: true, title: now.line3, roonAlbum: now.line3, artist: String(now.line2 || '').split(' / ')[0], cover: now.cover || (now.image ? RL + '/img?key=' + now.image + '&s=600' : ''), format: AM ? 'Apple Music' : (now.format || ''), tracks: [{ title: now.line1 || '', d: Math.round(Number(now.length) || 0) }] }); // Roon 쪽 음반 이름이 우리 이름과 다를 때, 우리가 튼 직후 바뀐 이름을 같은 음반으로 기억
function mine() { return !!(now && now.ok && album && ((album.key && now.site && now.site.key === album.key) || norm(now.line3) === norm(album.title) || (album.roonAlbum && norm(now.line3) === norm(album.roonAlbum)) || (alias && norm(now.line3) === alias))); }
const CONN_DL = 'https://github.com/scherchen99-Kim/analog-play-connect/releases/latest';
async function roonWhy() { /* Roon이 안 될 때 원인별 한 줄 (형 2026-12-05): Connect 꺼짐 = 받기 링크, Connect는 켜졌는데 Roon 허락 전 = 확장 켜기 */
  const off = '<span>Analog Play Connect is not running.</span> <a class="ap-dl" href="' + CONN_DL + '" target="_blank" rel="noopener">Download</a>';
  if (window.apHome || ATLAS) return 'Roon is not connected.';
  let b = ''; try { b = (window.apConnBase && window.apConnBase()) || (window.apConnFind && await window.apConnFind()) || ''; } catch (e) {}
  if (!b) return off;
  try { const r = await (window.apRealFetch || fetch)(b + '/status', { cache: 'no-store' }); const j = await r.json(); if (j && j.connected === false) { /* Connect가 막 켜져 Roon과 잇는 중일 땐 잠깐 false — 바로 '확장 켜기'를 띄우던 것 (형 2026-12-08): 15초 기다려 보고 이어지면 목록 다시 받기 */
    for (let i = 0; i < 10; i++) { await new Promise((ok) => setTimeout(ok, 1500)); try { const k = await (window.apRealFetch || fetch)(b + '/status', { cache: 'no-store' }).then((x) => x.json()); if (k && k.connected) { setTimeout(() => dispatchEvent(new Event('aproonup')), 50); return 'Connecting to Roon…'; } } catch (e) {} }
    return 'In Roon, open Settings → Extensions and enable Analog Play.'; } } catch (e) { return off; }
  return 'Roon is not connected.'; }
const CD2P = () => !MINI && innerWidth < innerHeight && innerWidth <= 760; /* 휴대폰 세로 */
function followNow() { /* 형 2026-12-05: 아이폰 — 앱을 닫아도 Roon은 계속 틀어서, 다시 열면 화면은 멈춤인데 소리는 나던 것 → 지금 나오는 음반을 기기에 올림(now=1). 방금 고른 음반은 덮지 않음. 형 2026-12-05: 데스크탑도 같이 (다시 열면 데모로 가던 것) */ if (MINI || ATLAS || !ALDECK()) return false; if (DEMO || AM) return false; /* 데모는 시작할 때 미리 정함 (껌뻑임 없게) */ if (!(now && now.ok && now.state === 'playing' && now.line3) || mine()) return false; return followGo(now.line3); }
const ALDECK = () => deck === 'lp' || deck === 'cd' || deck === 'tape'; /* Roon 앨범을 따라가는 기기 — 라디오·TV는 아님 (형 2026-12-05: 라디오 고르면 턴테이블로 가던 것) */
async function followDemo() { /* 데모 모드는 /rl/now를 데모가 대신 답해서 Roon이 안 보였음 → Connect에 따로 물어봄. 폰에서 데모 곡이 나오는 중이면 그대로 (형 2026-12-05) */ try { const d = await fetch(RL + '/now', { cache: 'no-store' }).then((r) => r.json()); if (d && d.zone === 'demo' && d.state === 'playing') return false; const b = window.apConnBase() || (window.apConnFind ? await window.apConnFind() : ''); if (!b) return false; const n = await (window.apRealFetch || fetch)(b + '/now', { cache: 'no-store' }).then((r) => r.json()); let last = ''; try { last = localStorage.getItem('apLast') || ''; } catch (e) {} if (n && n.ok && n.line3 && !/^demo:/.test(String(n.albumId || '')) && (n.state === 'playing' || (n.state === 'paused' && last !== 'demo'))) return followGo(n.line3); } catch (e) {} return false; } /* 형 2026-12-05: Roon으로 듣다가 다시 열면 데모로 떨어지던 것 — 마지막이 Roon이면 일시정지여도 그 앨범 */
function followGo(line3) { let pk = 0; try { pk = +sessionStorage.getItem('apPick') || 0; } catch (e) {} if (Date.now() - pk < 20000) return false; try { localStorage.setItem('apLast', 'roon'); } catch (e) {} const u = new URL(location.href); ['demo', 'rp', 'id', 'mv', 'am'].forEach((q) => u.searchParams.delete(q)); u.searchParams.set('now', '1'); u.searchParams.set('deck', deck); location.replace(u); return true; }

/* 하나 틀면 다른 건 꺼짐 (형 2026-12-07): 이 기기에서 데모·Apple Music을 듣는 중에 Roon이 새로 재생을 시작하면 이 기기 소리를 멈춤.
   반대(이 기기에서 틀면 Roon 멈춤)는 demo-shim·am-shim의 hushRoon. 앞서 넣은 'Roon 재생 중' 한 줄은 형이 '룬 꺼졌는데 표시돼 오류'라고 해서 뺌 */
if ((DEMO || AM) && !MINI && !ATLAS) {
  let base = '', prev = null;
  const chk = async () => { let n = null;
    try { if (!base) base = window.apConnBase() || (window.apConnFind ? await window.apConnFind() : ''); if (base) n = await (window.apRealFetch || fetch)(base + '/now', { cache: 'no-store' }).then((r) => r.json()); } catch (e) { n = null; }
    if (!n) return; const on = !!(n.ok && n.state === 'playing' && n.zone !== 'demo' && !/^demo:/.test(String(n.albumId || '')));
    if (on && prev === false && now && now.ok && now.state === 'playing') { post('/rl/control', { action: 'pause', zone: now.selected || now.zone || '' }); now.state = 'paused'; }   /* Roon이 '새로' 켜졌을 때만 — 우리가 Roon을 끄는 순간과 엉키지 않게 */
    prev = on; };
  setTimeout(chk, 1500); setInterval(chk, 3000);
}
function where() { // { idx, frac } of the playing track, or null
  if (!mine()) return null;
  const R = RLT[norm(now.line3)], l1 = norm(now.line1); let idx = -1;
  if (Number.isInteger(now.aidx) && album.tracks[now.aidx]) idx = now.aidx; /* Apple Music: 곡 번호를 바로 (형 2026-12-09 같은 이름 곡) */
  else if (now.local && Number.isInteger(now.index)) idx = now.index; /* 이 컴퓨터 출력: 곡 번호를 바로 */
  else if (now.dac && now.nas && Number.isInteger(now.nas.track)) idx = now.nas.track; // NAS 파일 재생기: 곡 번호를 바로 알려 줌
  else if (R && R.titles) { idx = R.titles.findIndex((t) => t === l1); if (idx < 0) idx = R.titles.findIndex((t) => l1 && (t.includes(l1) || l1.includes(t))); } else roonTracks(now.line3);
  if (idx < 0) idx = album.tracks.findIndex((t) => norm(t.title) === l1);
  if (idx < 0 && l1 && !now.local && !now.dac) { /* 이름이 조금 달라도 (대소문자·판마다 다른 표기) 단어가 가장 많이 겹치고 길이가 맞는 곡으로 — 못 찾으면 1번으로 가 버려 바늘이 1악장에 서던 것 (형 12/10) */
    const w1 = new Set(l1.split(' ')), L = Number(now.length) || 0; let best = -1, bs = 0;
    album.tracks.forEach((t, i) => { const tw = norm(t.title).split(' ').filter(Boolean); let sc = tw.filter((x) => w1.has(x)).length / Math.max(1, Math.max(tw.length, w1.size)); if (L && t.d && Math.abs(t.d - L) < 3) sc += 0.5; if (sc > bs) { bs = sc; best = i; } });
    if (bs >= 0.5) idx = best; }
  if (idx >= 0 && !Number.isInteger(now.aidx)) { const L = Number(now.length) || 0, same = album.tracks.map((t, i) => [t, i]).filter(([t]) => norm(t.title) === norm(album.tracks[idx].title)); if (same.length > 1 && L) idx = same.reduce((b, [t, i]) => (Math.abs((t.d || 0) - L) < Math.abs((album.tracks[b].d || 0) - L) ? i : b), same[0][1]); } /* 같은 이름 곡이 둘 이상이면 길이가 맞는 쪽 */
  if (idx < 0 || album.cont) idx = 0; /* 이어 듣기 앨범은 한 곡짜리 */
  let pos = Number(now.seek) || 0; const len = Number(now.length) || 0; if (now.state === 'playing') pos += (Date.now() - nowAt) / 1000;
  return { idx, frac: len ? Math.min(1, pos / len) : 0, pos, len };
}
/* 최근 재생 기록 (형 2026-12-08 'Recently played'): 이 앱으로 튼 앨범을 이 기기에 저장 — Roon·데모용. Apple Music은 Apple 기록을 씀 */
const plN = (v) => String(v || '').toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '');
const plGet = () => { try { const L = JSON.parse(localStorage.getItem('apPlayed') || '[]'); return Array.isArray(L) ? L : []; } catch (e) { return []; } };
let plLast = '';
const plAdd = (t, a) => { const k = plN(t); if (!k) return; const ka = plN(a); if (plLast === k + '|' + ka) return; plLast = k + '|' + ka; const L = plGet().filter((e) => !(e.t === k && e.a === ka)); L.unshift({ t: k, a: ka }); try { localStorage.setItem('apPlayed', JSON.stringify(L.slice(0, 500))); } catch (e) {} };
const plSame = (e, t, a) => e.t === t && (!e.a || !a || a.includes(e.a.slice(0, 8)) || e.a.includes(a.slice(0, 8)));   /* 연주자 표기가 출처마다 조금 달라 앞 8글자만 맞춤 */
window.apPlayedRank = (x, L) => { const t = plN(x.title), a = plN(x.artist), i = (L || plGet()).findIndex((e) => plSame(e, t, a)); return i < 0 ? 1e9 : i; };   /* 안 들은 판은 맨 뒤 */
let miniBusy = false;
async function poll() {
  try { const o = now; now = await fetch(RL + '/now', { cache: 'no-store' }).then((r) => r.json()); nowAt = Date.now(); if (!o || o.line1 !== now.line1 || o.state !== now.state) apT('now ' + now.state + ' ' + String(now.line1).slice(0, 30)); } catch (e) {}
  if (!MINI && now && now.ok && now.state === 'playing') { const t = (album && album.title) || now.line3, a = (album && album.artist) || now.line2; if (t) plAdd(t, a); }   /* 최근 재생 기록 */
  autoOut();
  // 오토 리턴 (형 2026-11-28): 마지막 곡이 끝나면 바늘이 들려 거치대로, 판은 천천히 멈춤 · Roon이 다른 음반을 이어 틀면 멈춤
  { const w = where(), last = album ? album.tracks.length - 1 : -1;
    if (w && w.idx === last && w.frac > 0.9) endSeen = Date.now();
    const ended = !w || w.idx !== last || now.state === 'stopped'; // 다른 음반·다른 곡으로 넘어갔거나 멈춤
    if (endSeen && !parked && !hold && !cue && Date.now() - endSeen < 15000 && ended && CONT() && !MINI) { endSeen = 0; contOn = true; contAt = Date.now(); } /* 이어 듣기: 멈추지 않고 다음 곡을 기다림 */
    else if (endSeen && !parked && !hold && !cue && Date.now() - endSeen < 15000 && ended) {
      endSeen = 0; parked = true; power = false;
      if (now && now.ok && now.state === 'playing') post('/rl/control', { action: 'pause', zone: now.selected || now.zone || '', auto: true }); // 저절로 멈춤: 서버가 우리가 건 재생일 때만 따름
    } }
  if (contOn && now && now.ok) { /* 이어 듣기: 곡이 바뀌면 그 곡 앨범으로 바꿔 보임 · 15초 넘게 아무것도 안 나오면 끝 */
    if (now.state === 'playing') contAt = Date.now();
    const diff = now.line3 && album && (norm(now.line3) !== norm(album.title) || (album.cont && norm(now.line1) !== norm((album.tracks[0] || {}).title)));
    if (now.state === 'playing' && diff && !contBusy) { contBusy = true; contAlbum().then((a) => { if (a && a.title) { useAlbum(a); power = true; parked = false; } }).catch(() => {}).finally(() => { contBusy = false; }); }
    else if (now.state === 'stopped' && Date.now() - contAt > 15000) { contOn = false; parked = true; power = false; } }
  if (playWait && now && now.ok) { if (mine() || norm(now.line3 || '') !== playWait.from) playWait = null; else if (Date.now() > playWait.until) { playWait = null; hold = null; parked = true; power = false; needWhy = 'notfound'; needNote(); } }
  if (aliasWait && now && now.ok && now.line3) { if (Date.now() > aliasWait.until) aliasWait = null; else if (norm(now.line3) !== aliasWait.from) { alias = norm(now.line3); aliasWait = null; } }
  if (now && now.state === 'playing' && lastState && lastState !== 'playing') { if (mine()) power = true; if (parked && !hold) parked = false; } if (now) lastState = now.state;
  if ((DEMO || AM) && !MINI && parked && !hold && !cue && now && now.ok && now.state === 'playing' && mine() && Date.now() - stopUntil > 1500) { parked = false; power = true; } /* 형 2026-12-08 '바늘 제자린데 소리가 계속나': 이 기기에서 나는 소리면 바늘·판도 따라감 */
  if (ATLAS || RPEND) atlasPend();
  if (PUB && pubOk && album && mine() && !album.__q && now.state === 'playing') { album.__q = 1; pubTracks(album.title).then((t) => { if (t.length && t.length !== album.tracks.length) { album.tracks = t; useAlbum(album); } }); }
  if (MINI) { parked = !mine(); power = true; } // 메인 칸: 바늘은 판 위 그 자리, 판은 멈춤이어도 늘 돎 — 움직임이 있게 (형 2026-11-29)
  if (MINI && now && now.ok && album && norm(now.line3 || '') !== norm(album.title || '') && !miniBusy) { miniBusy = true; loadAlbum('', '').then(useAlbum).finally(() => { miniBusy = false; }); }
  setTimeout(poll, 1000);
}
// 아이폰 가로: 맨 아래 곡 번호 줄 (형 2026-11-30) — 누르면 그 곡, 라디오일 땐 주파수
function buildStrip(a) { if (!PHONE) return; let el = $('tstrip'); if (!el) { el = document.createElement('div'); el.id = 'tstrip'; el.className = 'tstrip'; document.body.appendChild(el);
    el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if ((b.dataset.tl != null || b.dataset.tt != null || b.dataset.tq != null) && window.__tvPlayV) { window.__tvPlayV(b); return; } if (b.dataset.c != null) { const t = $('tvlist') && $('tvlist').querySelector('[data-c="' + b.dataset.c + '"]'); if (t) t.click(); } else if ((b.dataset.ra != null || b.dataset.rk != null) && window.__rdScrClick) { window.__rdScrClick(b); } else if (b.dataset.r != null) { const t = $('rlist') && $('rlist').querySelector('[data-r="' + b.dataset.r + '"]'); if (t) t.click(); } else { const t = $('list').querySelector('[data-i="' + b.dataset.i + '"]'); if (t) t.click(); } }); }
  el.dataset.k = stripKey();
  el.innerHTML = deck === 'tv' ? tvItemsH((c, i) => '<button data-c="' + i + '">' + c.name + '</button>', (v) => '<button ' + v.a + '>' + String(v.x.title).replace(/[<&]/g, '') + (v.x.artist ? '<span style="opacity:.55"> · ' + String(v.x.artist).replace(/[<&]/g, '') + '</span>' : '') + '</button>') /* 형 2026-12-09 '곡목만 있고 가수는 없네': 아이폰 TV 목록에 가수 (흐리게) */ : RAD() ? ((window.__rdScrH && window.__rdScrH('strip')) || STATIONS.map((s, i) => '<button data-r="' + i + '">' + s.name + '</button>').join('')) : (a || album || { tracks: [] }).tracks.map((t, i) => '<button data-i="' + i + '">' + (album ? tno(i) : String(i + 1).padStart(2, '0')) + '<em class="tn">' + String(t.title || '').replace(/[<&]/g, '') + '</em></button>').join(''); } /* 곡 이름은 세로에서만 보임 */
function stripCur(i) { const el = $('tstrip'); if (!el) return; el.querySelectorAll('button').forEach((b) => { const on = +(b.dataset.r ?? b.dataset.c ?? b.dataset.i) === i; if (on !== b.classList.contains('cur')) { b.classList.toggle('cur', on); if (on) b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } }); }
function hud() {
  if (deck === 'tv') { tvHud(); return; }
  if (RAD()) { radioHud(); return; }
  if (MINI) { const on = !!(album && album.title); $('m-lb').textContent = on ? 'NOW PLAYING' : 'LISTENING ROOM';
    $('m-tt').textContent = on ? album.title : 'Nothing playing'; $('m-ar').textContent = on ? (album.artist || '') : 'Load an album with the 3D button in album details'; }
  const w = where();
  const ci = cue && cue.idx != null ? cue.idx : hold && hold.idx >= 0 ? hold.idx : w ? w.idx : -1; // 고른 곡으로 가는 동안엔 그 곡을 밝게
  document.querySelectorAll('#list button').forEach((b) => b.classList.toggle('cur', +b.dataset.i === ci)); stripCur(ci); if (ci >= 0 && ci !== hud.lci) { const L = $('list'), b = L && L.querySelector('button[data-i="' + ci + '"]'); if (b && L.clientHeight && Date.now() - (L.__us || 0) > 4000) { const t = b.getBoundingClientRect().top - L.getBoundingClientRect().top + L.scrollTop, h = b.offsetHeight; if (t < L.scrollTop + 8 || t + h > L.scrollTop + L.clientHeight - 8) L.scrollTo({ top: Math.max(0, t - L.clientHeight * 0.3), behavior: hud.lci == null ? 'auto' : 'smooth' }); } hud.lci = ci; }   /* 형 2026-12-10 '22번 곡 골랐는데 안 뜸': 지금 곡이 목록 밖이면 목록을 그 곡까지 내림 (형이 방금 목록을 굴렸으면 4초 기다림) */
  { const cpE = $('i-cp'); if (cpE) { let c = window.__demoComposer || ''; if (!c) try { c = roonComp(); } catch (e) { c = AM && now && now.ok && now.composer ? String(now.composer) : ''; } if (cpE.textContent !== c) cpE.textContent = c; } }   /* 형 2026-12-11 '작곡가가 어디에도 안 보임': NOW PLAYING 곡 위에 작곡가 전체 이름 */ $('i-nt').textContent = w ? (album.tracks[w.idx] ? album.tracks[w.idx].title : now.line1) : album && album.tracks && album.tracks[0] ? album.tracks[0].title || '' : (now && now.ok && now.line1 ? now.line1 : ''); /* Roon이 다른 판을 틀고 있으면 그 곡명을 이 판 표지·연주자와 섞지 않음 — 올려 둔 판의 첫 곡 (형 2026-12-06) */
  $('i-st').textContent = w ? (now.state === 'playing' ? 'NOW PLAYING' : now.state === 'paused' ? 'PAUSED' : 'STOPPED') : (now && now.ok && now.line3 ? 'NOW PLAYING · ' + now.line3 : '');
  $('i-bar').style.width = w ? (Math.min(1, w.frac) * 100).toFixed(1) + '%' : '0%';
  $('h-tm').innerHTML = w ? ('<span>' + (sideOn() ? 'SIDE ' + (lpSide ? 'B' : 'A') + ' · ' : '') /* 지금 판에 올라간 면 */ + 'TRACK ' + (() => { const n = album.tracks.length; let k = 0; try { k = sideOn() ? sideK(album.tracks) : 0; } catch (e) {} if (!(k > 0 && k < n)) return String(w.idx + 1).padStart(2, '0') + ' / ' + String(n).padStart(2, '0'); const B = w.idx >= k; return String(B ? w.idx - k + 1 : w.idx + 1).padStart(2, '0') + ' / ' + String(B ? n - k : k).padStart(2, '0'); })() /* 형 2026-12-11 'A/B로 나뉘면 그 면 안의 번호': A면 01/03, B면 01/03 */ + '</span><span>' + fmt(w.pos) + ' / ' + fmt(w.len) + '</span>') : sideOn() ? '<span>SIDE ' + (lpSide ? 'B' : 'A') + '</span><span></span>' : ''; /* 멈춰 있어도 지금 판의 면 (형 2026-12-09) */ // 형 2026-11-28: 곡 번호와 시간을 양끝으로
}

// ---------- dropping the needle = play from there ----------
async function playAt(r) { endSeen = 0; apT('playAt');
  if (!rec || !album) return;
  if (r <= R_DISC && r >= R_LABEL) { parked = false; power = true; hold = { idx: -1, al: alphaForRadius(r), until: Date.now() + 30000 }; }   /* 형 12/10 '바늘이 앞으로 돌아왔다 제자리': Roon 상태를 묻는 동안(0.3초) 바늘이 거치대 쪽으로 끌려가다 그 자리에 붙잡혔음 → 놓은 자리를 바로 붙잡음 */
  if (!DEMO && !AM && !ATLAS && !window.apHome && r <= R_DISC && r >= R_LABEL) { const z = await fetch(RL + '/status', { cache: 'no-store' }).then((x) => x.json()).catch(() => null); apT('status<'); if (z && !z.saved && (z.connected || (z.zones || []).length)) { needWhy = 'zone'; needNote(); return; } } /* 공개 주소: 존을 고르기 전엔 재생 안 함 — 아무 존에서나 소리 나지 않게 */
  const zone = (now && (now.selected || now.zone)) || '';
  if (r > R_DISC || r < R_LABEL) { if (now && now.ok && now.state === 'playing') post('/rl/control', { action: 'pause', zone }); parked = true; hold = null; power = false; return; }  // 거치대에 올림: 그대로 둠
  parked = false; power = true; // 바늘을 판에 놓으면 모터도 켜짐
  const th = thetaForRadius(rec.rec.rTab, r); let idx = rec.tr.findIndex((t) => th < t.theta1); if (idx < 0) idx = rec.tr.length - 1;
  const t = rec.tr[idx]; let frac = Math.max(0, Math.min(0.97, (th - t.theta0) / (t.theta1 - t.theta0))); if (frac < 0.004) frac = 0; // 곡 첫머리면 정확히 처음부터
  return playIdx(idx + (rec.off || 0), frac); /* A·B면: 판엔 지금 면만 → 앨범 곡 번호로 */
}
// 그 곡·그 지점부터 재생 (바늘·CD 버튼 공통)
window.apAlbumKind = () => { if (AM) return { kind: 'apple' }; if (DEMO || !album) return { kind: DEMO ? 'demo' : '' }; const z = (now && (now.selected || now.zone)) || ''; return { kind: album.kind === 'roon' || album.pend || (NOWM && now && !now.local) ? 'roon' : album.id ? 'file' : '', zone: z }; };
/* 출력 자동 (형 2026-12-06): Roon(·폴더)이 실제로 재생 중이면 설정 출력을 'DAC · Roon'으로 — 지금 소리 나는 곳에 맞춤.
   형이 설정에서 직접 '이 기기'를 고르면 그 곡(존+앨범)이 계속 나오는 동안은 다시 바꾸지 않음(apOutPin). 화면만 바꾸고 Roon에는 아무 명령도 안 보냄 (R6) */
window.apRoonNow = () => (!DEMO && !AM && now && now.ok && now.state === 'playing' && now.zone ? { zone: now.zone, key: now.zone + '|' + (now.line3 || '') } : null);
function autoOut() { const p = window.apRoonNow(); if (!p) return; try { if (localStorage.getItem('apOut') === 'roon' || localStorage.getItem('apOutPin') === p.key) return; localStorage.setItem('apOut', 'roon'); } catch (e) { return; } dispatchEvent(new CustomEvent('apout')); }
function devNote() { /* '이 기기'를 골라 둔 채 스트리밍·폴더 앨범을 틀면: 실제로 어디서 나오는지 한 줄 (형 2026-12-05) */ let out = ''; try { out = localStorage.getItem('apOut') || ''; } catch (e) {} if (out === 'roon') return; const k = window.apAlbumKind(); if (k.kind !== 'roon') return; /* 스트리밍만 (형 2026-12-06) */
  let d = $('aptoast'); if (!d) { d = document.createElement('div'); d.id = 'aptoast'; d.className = 'aptoast'; document.body.appendChild(d); }
  d.innerHTML = '<div>' + 'Streaming albums play only through Roon.' + '</div><div>' + (k.zone ? '<span>Plays on</span> <b></b>' : 'Choose where to play under External DAC.') + '</div>'; if (k.zone) d.querySelector('b').textContent = k.zone;
  d.classList.add('on'); clearTimeout(d.__t); d.__t = setTimeout(() => d.classList.remove('on'), 4500); }
async function playIdx(idx, frac) { endSeen = 0; if (!rec || !album) return; devNote();
  const zone = (now && (now.selected || now.zone)) || ''; parked = false; power = true;
  hold = { idx, frac, until: Date.now() + 20000 }; // Roon이 실제로 그 위치를 알려 줄 때까지 바늘은 놓은 자리
  { const t = rec.tr[idx - (rec.off || 0)]; if (deck === 'lp' && t) hold.al = alphaForRadius(grooveRadius(rec.rec.rTab, t.theta0 + Math.max(0.5, frac * (t.theta1 - t.theta0)))); }   /* 붙잡는 자리 = 고른 곡·위치 (그때 바늘이 어디 있었든) */
  const w = where();
  if (PUB && !pubOk) { needNote(); return; }
  if (!DEMO && !AM) { const k = idx + '|' + Math.round(frac * 20) + '|' + (album.title || ''); if (lastPI && lastPI.k === k && Date.now() - lastPI.t < 5000) return; lastPI = { k, t: Date.now() }; }   /* 형 2026-12-09 '돌다가 제자리 소리 안 남': Roon이 늦어 같은 자리를 또 누르면 명령이 두 번 겹쳐 꼬였음 → 5초 안 같은 자리는 한 번만 */
  const fn = flipNext; flipNext = false;
  if (fn && w && !now.local && w.idx === idx - 1 && !(frac > 0.01)) { if (DEMO || AM) { await post('/rl/control', { action: 'next', zone }); post('/rl/control', { action: 'play', zone }); } else post('/rl/control', { action: 'next', zone }); }   /* Apple Music·데모는 멈춘 채로 다음 곡에 가면 안 틀 수 있어 play도 */ /* 뒤집은 뒤: 멈춰 둔 A면 마지막 곡 → 다음 곡(B면 첫 곡) 바로 */
  else if (w && w.idx === idx) { await post('/rl/seek', { fraction: frac, zone }); post('/rl/control', { action: 'play', zone }); }
  else if (PUB && w) { if (!(await pubJump(idx, frac))) { aliasWait = null; atlasStart(idx, frac); } }
  else if (RPEND && !w && album.pend) { aliasWait = { from: norm(now && now.line3), until: Date.now() + 20000 }; playWait = { from: norm(now && now.line3), until: Date.now() + 15000 }; pend = { idx, frac, until: Date.now() + 25000, nas: false }; post(album.pend.u, album.pend.b); } /* 올려 둔 Roon 앨범: 이제 Roon에서 틀고, 고른 곡·자리로 이어서 */
  else if (ATLAS && (!w || now.dac)) { aliasWait = w ? null : { from: norm(now && now.line3), until: Date.now() + 20000 }; if (!w) playWait = { from: norm(now && now.line3), until: Date.now() + 15000 }; atlasStart(idx, frac); } // Atlas: 부모 창의 재생(코부즈=Roon, NAS=파일 재생기) // 늘 재생 (바늘 들 때 멈췄을 수 있음)
  else if (w && !now.local) { const m = RLT[norm(now.line3)] || { album: now.line3, artist: now.line2 }; await post('/rl/tracks/play', { index: idx, album: m.album, artist: m.artist, zone, fraction: frac }); }
  else if (!album.id && (album.kind === 'roon' || album.roonAlbum)) { aliasWait = { from: norm(now && now.line3), until: Date.now() + 20000 }; await post('/rl/tracks/play', { index: idx, album: album.roonAlbum || album.title, artist: album.roonArtist || album.artist || '', zone, fraction: frac }); }   /* 형 2026-12-09: Roon이 멈춤(stopped)이 되면 지금 판을 못 알아보고 내 파일 재생(/api/play)으로 가서 'Album not found' → Roon 판은 Roon에서 찾아 틂 */
  else { aliasWait = { from: norm(now && now.line3), until: Date.now() + 20000 }; await post('/api/play', { id: album.id, index: idx > 0 ? idx : null, zone, fraction: frac }); } // 음반 번호로 정확히 · 서버가 무음+위치 처리
}
// 바늘을 드는 순간 소리가 끊김 (형 2026-11-28: 최대한 아날로그처럼)
// 안 될 때는 원인별로 바로 할 일 한 줄만 (형 2026-11-29)
let needWhy = 'off', playWait = null; /* 재생을 눌렀는데 음악이 안 바뀌면 바늘을 돌려놓고 한 줄 안내 (형 2026-11-29) */
function needNote() { const n = $('need'); if (!n) return;
  const M = { off: ['The connector app is not running', "Open 'The Classical Atlas Roon' from Applications. If you don't have it, download and install it.", true],
    roon: ['Allow access in Roon', "In Roon → Settings → Extensions, click 'Enable' next to 'The Classical Atlas'.", false],
    old: ['Update the connector app', 'Download and reinstall once. Later updates are automatic.', true],
    zone: ['Choose where to play', 'Open Settings › Output › External DAC and choose where to play.', false], /* Connect: 존을 아직 안 고름 (형 2026-12-05) */
    notfound: ['Album not found in Roon', (deck === 'lp' ? 'The tonearm is back on its rest. ' : 'Playback stopped. ') + 'Find and play this album in Roon directly.', false] }[needWhy] || [];
  $('need-t').textContent = M[0] || 'For Roon users'; $('need-s').textContent = M[1] || ''; $('need-a').hidden = !M[2]; n.hidden = false; }
if (PUB) (async () => { let h = null; try { const c = new AbortController(); setTimeout(() => c.abort(), 4000); h = await fetch(RL + '/hello', { cache: 'no-store', signal: c.signal }).then((r) => r.json()); } catch (e) {}
  pubOk = !!(h && h.connected && (h.features || []).includes('listen'));
  needWhy = !h || !h.app ? 'off' : !(h.features || []).includes('listen') ? 'old' : !h.connected ? 'roon' : '';
  if (!pubOk && !MINI) needNote(); })();
// ---------- 공개용: 곡 목록·곡 이동은 연결 프로그램의 재생 목록(queue)으로 ----------
const LTK = (t) => 'alLT:' + norm(t);
async function pubQueue() { try { const d = await Promise.race([fetch(RL + '/queue', { cache: 'no-store' }).then((r) => r.json()), new Promise((_, no) => setTimeout(() => no(new Error('queue timeout')), 4000))]); /* 형 12/12 '앱에서 3D가 안 나옴': Roon이 재생 중일 때 재생 목록 요청이 답 없이 멈추면 화면을 아예 안 그렸음 → 4초 넘으면 포기하고 그림 */ return (d && d.ok && d.items) || []; } catch (e) { return []; } }
async function pubTracks(title) { // 이 음반이 지금 걸려 있으면 재생 목록에서, 아니면 전에 본 목록(이 브라우저에 기억)
  let saved = null; try { saved = JSON.parse(localStorage.getItem(LTK(title)) || 'null'); } catch (e) {}
  const q = (await pubQueue()).filter((i) => norm(i.album) === norm(title));
  if (q.length && (!saved || q.length >= saved.length)) { const t = q.map((i) => ({ title: i.title, d: Number(i.length) || 0 })); try { localStorage.setItem(LTK(title), JSON.stringify(t)); } catch (e) {} return t; }
  return saved || [];
}
async function pubJump(idx, frac) { // 재생 목록에서 그 곡을 찾아 그 곡부터 (못 찾으면 false)
  const want = album.tracks[idx] && norm(album.tracks[idx].title); if (!want) return false;
  const nth = album.tracks.slice(0, idx).filter((t) => norm(t.title) === want).length;
  const q = (await pubQueue()).filter((i) => norm(i.title) === want && norm(i.album) === norm(now.line3));
  const hit = q[Math.min(nth, q.length - 1)]; if (!hit) return false; // 재생 목록은 지금 곡부터라 앞 곡은 없음 → 못 찾으면 음반 처음부터
  await post('/rl/queue/play', { id: hit.id }); if (frac > 0.01) pend = { idx, frac, until: Date.now() + 15000, nas: true }; return true;
}
// Atlas: 음반 처음 재생은 부모 창에 맡기고, 곡·위치는 음반이 나오기 시작하면 맞춤
let pend = null;
function atlasStart(idx, frac) {
  try { AP() && AP().atlasListenStart && AP().atlasListenStart(idx); } catch (e) {}
  pend = { idx, frac, until: Date.now() + 25000, nas: album.kind === 'nas' };
}
function atlasPend() {
  if (!pend) return; if (Date.now() > pend.until) { pend = null; return; }
  const w = where(); if (!w || now.state !== 'playing') return;
  const zone = now.selected || now.zone || '', p = pend; pend = null;
  if (PUB && w.idx !== p.idx) { pubJump(p.idx, p.frac); return; }
  if (w.idx !== p.idx && !p.nas) { const m = RLT[norm(now.line3)] || { album: now.line3, artist: now.line2 }; post('/rl/tracks/play', { index: p.idx, album: m.album, artist: m.artist, zone, fraction: p.frac }); }
  else if (p.frac > 0.01) post('/rl/seek', { fraction: p.frac, zone });
}
function liftNeedle() { endSeen = 0; const zone = (now && (now.selected || now.zone)) || ''; if (now && now.ok && now.state === 'playing') { /* 어떤 음반이든 바늘 들면 끊김 */ post('/rl/control', { action: 'pause', zone }); now.state = 'paused'; } hold = { idx: -1, until: Date.now() + 30000 }; }
// 곡목을 누르면: 바늘이 들려 그 곡 홈으로 옮겨 가고, 내려앉는 순간에 소리 (형 2026-11-28 — 이 창에서만)
let cue = null, flipNext = false, lastPI = null;   /* flipNext: A면 끝에서 미리 멈춰 둠 → 뒤집고 바늘이 닿을 때 Roon '다음 곡' 한 번으로 (형 2026-12-09) */
const idxAtR = (r) => { if (!rec) return -1; const th = thetaForRadius(rec.rec.rTab, r); let i = rec.tr.findIndex((t) => th < t.theta1); if (i < 0) i = rec.tr.length - 1; return i + (rec.off || 0); };
function cueTo(r, idx) {
  if (cue && cue.raf) cancelAnimationFrame(cue.raf);
  const a0 = S.al, a1 = alphaForRadius(r), z0 = S.zt, t0 = performance.now(), LIFT = 350, MOVE = 400 + Math.abs(a1 - a0) * 2600, DROP = 450;
  const now1 = (DEMO || AM) && PHONE && !window.__apNative; /* 형 2026-12-09 '애플은 바늘이 가는 중에 플레이': 앱 안은 누름 없이도 소리가 허락됨(mediaTypesRequiringUserActionForPlayback 없음) → 앱에선 바늘이 닿을 때 */ /* 형 2026-12-08: 아이폰 Apple Music도 — 바늘이 다 내려간 뒤에 틀면 아이폰이 '누름'으로 안 쳐서 막힘 */ /* 아이폰 데모: 누르는 순간에만 소리를 허락 → 소리는 바로, 바늘은 화면에서 그대로 움직임 (형 2026-11-30: 단순하게) */
  apT('cue tap'); if (now1) playAt(r);
  hold = { idx: idx == null ? -1 : idx, until: Date.now() + 30000 };
  const me = cue = { r, idx, now1, t0, end: 0 };   /* 바늘 멈춤 막기 (형 12/9 '거치대와 판 사이에 멈춰 선 적'): 이 움직임 자신만 다루고, 오류·놓친 프레임이 있어도 끝까지 내려앉게 */
  /* 형 2026-12-09 'Roon은 불러오는 데 시간이 걸려 늦게 플레이': Roon은 명령 → 소리까지 1초쯤 걸림 → 바늘이 닿기 1초 전에 미리 명령 (데모·Apple Music은 이 기기에서 바로 나와서 닿을 때) */
  const w0 = where(), ti = idxAtR(r), fast = !!w0 && (w0.idx === ti || (flipNext && w0.idx === ti - 1));
  const LEAD = (DEMO || AM) ? 0 : fast ? Math.min(1000, LIFT + MOVE + DROP) : LIFT + MOVE + DROP;   /* 형 '3~4초': Roon이 곡을 찾아야 하면(느림) 누르는 순간 명령 / 같은 곡·뒤집은 뒤 다음 곡(빠름, 1초대)이면 닿기 1초 전 — 형 2026-12-09 '바늘이 가기 전에 곡이 시작' */
  me.end = LIFT + MOVE + DROP; me.land = () => { if (cue !== me) return; S.al = a1; S.zt = 0; cue = null; if (!me.now1) playAt(r); };
  const step = () => { if (cue !== me) return; try {
    const t = performance.now() - t0, e = (x) => x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
    if (LEAD && !me.now1 && t >= LIFT + MOVE + DROP - LEAD) { me.now1 = true; playAt(r); if (cue !== me) return; }   /* Roon 미리 */
    if (t < LIFT) { S.zt = z0 + (5e-3 - z0) * e(t / LIFT); }
    else if (t < LIFT + MOVE) { S.zt = 5e-3; S.al = a0 + (a1 - a0) * e((t - LIFT) / MOVE); }
    else if (t < LIFT + MOVE + DROP) { S.al = a1; S.zt = 5e-3 * (1 - e((t - LIFT - MOVE) / DROP)); }
    else { me.land(); return; }   // 바늘이 닿을 때 재생
    me.raf = requestAnimationFrame(step);
  } catch (err) { apT('cue err ' + (err && err.message)); me.land(); } };
  cue.raf = requestAnimationFrame(step);
}
for (const ev of ['wheel', 'touchmove']) $('list').addEventListener(ev, () => { $('list').__us = Date.now(); }, { passive: true }); $('list').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || !rec || flip) return; const bi = +b.dataset.i;
  if (deck === 'lp' && sideOn() && sideOf(bi) !== lpSide) { document.querySelectorAll('#list button').forEach((x) => x.classList.toggle('cur', x === b)); startFlip(sideOf(bi), bi); return; } /* 다른 면 곡 = 판 뒤집고 그 곡으로 */
  const t = rec.tr[bi - (rec.off || 0)]; if (!t) return;
  document.querySelectorAll('#list button').forEach((x) => x.classList.toggle('cur', x === b));
  if (deck !== 'lp') { cdStop = false; playIdx(+b.dataset.i, 0); return; }
  liftNeedle(); parked = false; power = true;
  cueTo(grooveRadius(rec.rec.rTab, t.theta0 + 0.5), bi); });

// START/STOP 버튼 자리 (vinyl render.js buttons 첫 상자, 윗면 높이)
const cpHit = (x, y, cx, r) => { const fy = CPF.y - 0.004, p = renderer.pickFront && renderer.pickFront(x, y, fy); if (p && Math.hypot(p[0] - cx, p[1] - CPF.z) < r) return true; const c = cdToScreen([cx, fy, CPF.z]), e = cdToScreen([cx + r, fy, CPF.z]); return !!(c && e) && Math.hypot(x - c[0], y - c[1]) < Math.max(20, Math.hypot(e[0] - c[0], e[1] - c[1]) * 1.3); }; /* LP 4 앞면 가운데 단추·노브: 손가락 크기만큼 넉넉히 (형 2026-12-09) */
const onStart = (x, y) => { if (model === 'compact') return deck === 'lp' && cpHit(x, y, CPF.btn[1], CPF.br + 0.002); const p = renderer.pick(x, y, btnZ()); return !!p && p[0] - bxo() > -0.102 && p[0] - bxo() < -0.076 && p[1] - byo() > -0.177 && p[1] - byo() < -0.159; /* 두 스타일 같은 자리: 가운데 = 잠시 멈춤 */ };
// 곡 시작 버튼 (형 2026-11-29): 언제 누르든 바늘이 첫 곡 시작점으로 가서 재생
const onCue = (x, y) => { if (model === 'compact') return deck === 'lp' && cpHit(x, y, CPF.btn[0], CPF.br + 0.002); const p = renderer.pick(x, y, btnZ()); return !!p && p[0] - bxo() > -0.130 && p[0] - bxo() < -0.104 && p[1] - byo() > -0.177 && p[1] - byo() < -0.159; /* 두 스타일 같은 자리: 왼쪽 = 곡 시작 */ };
const needleOn = () => !parked && (!!cue || !!hold || !!where());
function cueButton() {
  if (!rec || !rec.tr[0]) return;
  if (cue && cue.raf) cancelAnimationFrame(cue.raf); cue = null; /* 재생 중에 눌러도 첫 곡 처음부터 다시 (형 2026-11-29: 멈춤은 셋째 버튼) */
  liftNeedle(); parked = false; power = true;
  cueTo(grooveRadius(rec.rec.rTab, rec.tr[0].theta0 + 0.5), rec.off || 0);
}
// 셋째 버튼 = 멈춤 (형 2026-11-28): 누르면 소리 멈추고 바늘이 거치대로, 돌아가는 동안 빨간불
const onStopBtn = (x, y) => { if (model === 'compact') return deck === 'lp' && cpHit(x, y, CPF.btn[2], CPF.br + 0.002); const p = renderer.pick(x, y, btnZ()); return !!p && p[0] - bxo() > -0.074 && p[0] - bxo() < -0.048 && p[1] - byo() > -0.177 && p[1] - byo() < -0.159; /* 두 스타일 같은 자리: 오른쪽 = 멈춤 */ };
let stopUntil = 0;
function stopButton() { if (cue && cue.raf) cancelAnimationFrame(cue.raf); cue = null; liftNeedle(); playAt(1); stopUntil = Date.now() + 700; }
// 오른쪽 슬라이더 = 볼륨 (형 2026-11-28, 원래는 피치): 뒤로 밀면 크게, 앞으로 당기면 작게 · Roon에서 바꾸면 손잡이도 따라옴
const FAD = { y0: 0.130, lo: 0.085, hi: 0.175, z: -0.013, cy: -0.168 }; /* 형 2026-12-06: 볼륨 가로 — y0·lo·hi는 이제 x(왼쪽 작게·오른쪽 크게), cy는 홈의 앞뒤 자리 */ const fdx = () => model === 'vintage' ? 0.080 : 0, fcy = () => FAD.cy + (model === 'vintage' ? 0.007 : 0); /* 재생 버튼 줄 (빈티지 버튼은 7mm 뒤) */ /* 빈티지는 나무 위 오른쪽 */
const bxo = () => model === 'vintage' ? -0.033 : 0, byo = () => model === 'vintage' ? 0.007 : model === 'dj' ? -0.003 : 0; /* 빈티지 버튼은 글자 자리 때문에 7mm 뒤로 (형 2026-11-29) */ /* 빈티지 버튼은 왼쪽으로 */ const btnZ = () => model === 'vintage' ? -0.0175 : model === 'dj' ? -0.019 : -0.029; /* LP 3은 몸체가 LP 1보다 1cm 높음 */ /* 버튼 윗면 높이 */ const bdz = () => model === 'vintage' || model === 'dj' ? 0 : -0.010; /* 스타일 1은 몸체가 1cm 낮음 */ const CD_RPS = 100 / 3 / 60; /* 형 2026-12-06: LP처럼 33⅓회전 — 빠르면 판 그림이 안 보임 (예전: 3.5 = 초당 3.5바퀴) */ const CDK = 0.94; /* CD 화면 크기 = LP 몸체와 비슷하게 (형 2026-11-29) */ const fadZ = () => FAD.z - (model === 'vintage' ? 0.0055 : model === 'dj' ? 0 : 0.010); // 빈티지는 손잡이가 나무 윗면까지 내려가 있음 (형 2026-11-29: 볼륨이 안 먹던 것)
let vol = null, volHoldTill = 0;   // vol: 0..1
const volInfo = () => (now && now.ok && now.volume && now.volume.max > now.volume.min) ? now.volume : null; // dB 방식 출력도 (형 2026-11-29: 볼륨이 안 먹던 것 — 지금 출력이 dB 방식)
const dialV = () => Math.max(0, Math.min(1, ((S.faderY || 0) + FAD.y0 - FAD.lo - 0.008) / (FAD.hi - FAD.lo - 0.016))); /* 볼륨 0~1 (화면에 보이는 값) */
const onFader = (x, y) => { if (model === 'compact') return cpHit(x, y, CPF.kx, CPF.kr + 0.004); /* LP 4: 앞면 볼륨 노브 */ const p = renderer.pick(x, y, fadZ()); if (model === 'dj') { if (p && Math.hypot(p[0] - DJF.x, p[1] - DJF.y0) < DJF.r + 0.004) return true; const c = cdToScreen([DJF.x, DJF.y0, fadZ()]), e = cdToScreen([DJF.x + DJF.r, DJF.y0, fadZ()]); return !!(c && e) && Math.hypot(x - c[0], y - c[1]) < Math.max(22, Math.hypot(e[0] - c[0], e[1] - c[1]) * 1.4); } /* LP 3: 앞 왼쪽 볼륨 다이얼 (형 2026-12-08) — 손가락 크기만큼 넉넉히 */ const fy = FAD.y0 + fdx() + (S.faderY || 0); if (p && Math.abs(p[1] - fcy()) < 0.013 && Math.abs(p[0] - fy) < 0.013) return true; /* 형 2026-12-05: 아이폰에선 손잡이가 손톱만 해서 조금만 비껴도 화면이 돌던 것 — 손가락 크기(화면 26px 이상)만큼 넉넉히. 홈 빈자리는 그대로 화면 돌리기(소리 갑자기 커지지 않게) */ const c = cdToScreen([fy, fcy(), fadZ()]), e = cdToScreen([fy, fcy() - 0.015, fadZ()]); return !!(c && e) && Math.hypot(x - c[0], y - c[1]) < Math.max(26, Math.hypot(e[0] - c[0], e[1] - c[1]) * 2); };
let volCur = null, volGoal = null, volLoop = null; // 소리는 손잡이를 따라가되 한 번에 확 뛰지 않게 (0.15초마다 최대 6씩)
function volPump() {
  const v = volInfo(); if (!v || volGoal == null) { volLoop = null; return; }
  if (volCur == null) volCur = v.value;
  if (volCur === volGoal) { volLoop = null; return; }
  volCur += Math.max(-6, Math.min(6, volGoal - volCur));
  post('/rl/volume', { value: volCur, zone: now.selected || now.zone || '' });
  volLoop = setTimeout(volPump, 150); volHoldTill = Date.now() + 1800;
}
const devOut = () => { try { return localStorage.getItem('apOut') !== 'roon'; } catch (e) { return true; } }; /* 이 기기에서 소리 남 (Roon 출력 아님) */
const phoneVolNote = () => { const nr = deck === 'tv' || deck === 'radio' || deck === 'dab' || AM; /* 라디오·TV는 Roon과 무관 — Apple Music도 (형 2026-12-07 'CD 볼륨 줄였는데 원위치': 아이폰은 웹에서 Apple Music 소리 크기를 못 바꿈) */ if (!PHONE || !(DEMO || AM || deck === 'tv') || (!nr && !devOut())) return; const n = $('dnote'); if (n) { n.textContent = nr ? 'On iPhone, use the side buttons for volume' : 'Playing on this iPhone: use the side buttons for volume. With Roon output, this knob works.'; /* 형 2026-12-05: 아이폰에선 손잡이가 아예 안 되는 줄 오해 → Roon이면 된다고 같이 */ n.classList.add('on'); clearTimeout(n.__t); n.__t = setTimeout(() => n.classList.remove('on'), 2600); } }; /* 아이폰 데모: 웹에서 볼륨을 못 바꿈 — 만지는 순간 한 줄 (형 2026-11-30: 단순하게) */
function setVolFromY(py) { phoneVolNote();
  const v = volInfo(); if (!v) return;
  vol = Math.max(0, Math.min(1, (py - (FAD.lo + 0.008)) / (FAD.hi - FAD.lo - 0.016))); volHoldTill = Date.now() + 2500;
  volGoal = Math.round(v.min + vol * (v.max - v.min));
  if (!volLoop) { volCur = v.value; volPump(); }
}
function toggleMotor() {
  if ((DEMO || AM) && now && now.ok && now.state === 'playing' && mine()) power = true; /* 형 2026-12-08 '포즈 눌러도 반응없어': 화면은 멈춤인데 소리는 나던 때 → 실제 소리 기준으로 멈춤 */
  power = !power; const zone = (now && (now.selected || now.zone)) || '', w = where();
  if (!power) { if (now && now.ok && now.state === 'playing') { post('/rl/control', { action: 'pause', zone }); now.state = 'paused'; } hold = null; } // 판이 멈추면 소리도 멈춤, 바늘은 그 자리
  else if (w && !parked && !cue && S.zt < 1e-3 && now.state !== 'playing') ((DEMO || AM) && PHONE) ? post('/rl/control', { action: 'play', zone }) : setTimeout(() => { if (power && S.zt < 1e-3 && !parked) post('/rl/control', { action: 'play', zone }); }, 1200); /* 아이폰 데모: 누르는 순간 바로 */ // 판이 속도를 낸 뒤 이어서
}
// ---------- CD 플레이어 조작 (형 2026-11-29) ----------
// 윗면 버튼 4개: ◀◀ 이전 곡 · ▶❚❚ 재생/잠시 멈춤 · ■ 멈춤 · ▶▶ 다음 곡 / 판을 눌러도 재생·잠시 멈춤 / 오른쪽 손잡이 = 볼륨
let cdStop = true, cdMsg = null, cdPress = null, lpPress = null; /* LP 버튼 눌림 (형 2026-11-29) */
function cdBtnAt(x, y) { if (T3ON()) { const E = renderer.cam && renderer.cam.eye; if (!E || !frontSeen(tape3.FY)) return -1; for (let q = 0; q < 2; q++) { const p = tape3.volPos(q), c = cdToScreen(p), e2 = cdToScreen([p[0] + 0.0045, p[1], p[2]]); if (c && e2 && Math.hypot(x - c[0], y - c[1]) < Math.max(10, Math.hypot(e2[0] - c[0], e2[1] - c[1]) * 1.2)) return 10 + q; } for (const i of [5, 1, 2, 3]) { const p = tape3.keyPos(i), c = cdToScreen(p), e2 = cdToScreen([p[0] + TAPE3.KEY_W / 2, p[1], p[2]]); if (c && e2 && Math.hypot(x - c[0], y - c[1]) < Math.max(10, Math.hypot(e2[0] - c[0], e2[1] - c[1]) * 1.2)) return i; } return -1; } /* TAPE 3: 앞 은색 띠에 볼륨 +/− (10·11) · 건반 ■⏏ ◀◀ ▶ ▶▶ */ if (T2ON()) { if (!frontSeen(tape2.FY)) return -1; const hit = (p, r) => { const c = cdToScreen(p), e2 = cdToScreen([p[0] + r, p[1], p[2]]); return c && e2 && Math.hypot(x - c[0], y - c[1]) < Math.max(10, Math.hypot(e2[0] - c[0], e2[1] - c[1]) * 1.3); }; for (let i = 0; i < 6; i++) if (hit(tape2.keyPos(i), TAPE2.KEY.w / 2)) return i; if (hit(tape2.pwrPos(), 0.008)) return 6; if (hit(tape2.selPos(), 0.009)) return 7; if (hit(tape2.togPos(0), 0.006)) return 8; if (hit(tape2.togPos(1), 0.006)) return 9; return -1; } /* TAPE 2: 누름쇠 6개 · 전원 레버 */ if (CD2ON()) { if (cdModel === 3 && cd3) { const E = renderer.cam && renderer.cam.eye; for (let k = 0; k < 2; k++) { const p = cd3.volPos(k), c = cdToScreen(p), e2 = cdToScreen([p[0], p[1] + 0.0036, p[2]]); if (E && E[0] > p[0] && c && e2 && Math.hypot(x - c[0], y - c[1]) < Math.max(12, Math.hypot(e2[0] - c[0], e2[1] - c[1]) * 1.4)) return 5 + k; } } /* CD 3: 옆면 볼륨 +/− (형 2026-12-07) */ if (!frontSeen(CDX().FY)) return -1; for (let i = 0; i < 5; i++) { const p = CDX().btnPos(i), c = cdToScreen(p), e2 = cdToScreen([p[0] + (i === 4 ? 0.009 : CDX().BTN_W / 2), p[1], p[2]]); if (c && e2 && Math.hypot(x - c[0], y - c[1]) < Math.max(10, Math.hypot(e2[0] - c[0], e2[1] - c[1]) * 1.3)) return i; } return -1; } /* CD 2: 앞판 버튼 */ if (deck === 'cd' && frontSeen(CD.Y0)) { const c = cdToScreen([CD.PWR[0], CD.Y0 - 0.004, CD.PWR[1]]), e2 = cdToScreen([CD.PWR[0] + 0.0068, CD.Y0 - 0.004, CD.PWR[1]]); if (c && e2 && Math.hypot(x - c[0], y - c[1]) < Math.max(10, Math.hypot(e2[0] - c[0], e2[1] - c[1]) * 1.4)) return 4; } /* CD 1: 앞면 왼쪽 전원 (형 2026-12-01) */ const M = deck === 'tape' ? TAPE : CD; const p = renderer.pick(x, y, M.BTN_Z); if (!p || Math.abs(p[1] - M.BTN_Y) > (deck === 'tape' ? M.BTN_HD + 0.002 : M.BTN_R + 0.003)) return -1; return M.BTN_X.findIndex((bx) => Math.abs(p[0] - bx) < (deck === 'tape' ? TAPE.BTN_W / 2 + 0.002 : M.BTN_R + 0.003)); }
function cdToScreen(P) { const m = renderer.cam && renderer.cam.vp; if (!m) return null; const x = m[0] * P[0] + m[4] * P[1] + m[8] * P[2] + m[12], y = m[1] * P[0] + m[5] * P[1] + m[9] * P[2] + m[13], w = m[3] * P[0] + m[7] * P[1] + m[11] * P[2] + m[15]; if (w <= 0) return null; const r = canvas.getBoundingClientRect(); return [r.left + (x / w * 0.5 + 0.5) * r.width, r.top + (0.5 - y / w * 0.5) * r.height]; }
const frontSeen = (fy) => { const E = renderer.cam && renderer.cam.eye; return !E || E[1] < fy - 0.002; }; /* 앞면 조작부는 앞면이 보일 때만 (형 2026-12-01: 뒤에서 돌리다 누르니 앞 볼륨이 켜짐) */
function tapeSlide(x, y) { if (!frontSeen(TAPE.KY)) return null; const K = TAPE, a = cdToScreen([K.SLD[0] + K.CAP_W / 2, K.KY - 0.004, K.SLD[2]]), b = cdToScreen([K.SLD[1] - K.CAP_W / 2, K.KY - 0.004, K.SLD[2]]), h = cdToScreen([K.SLD[0] + K.CAP_W / 2, K.KY - 0.004, K.SLD[2] + K.CAP_H / 2]); if (!a || !b || !h) return null;
  const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1, t = ((x - a[0]) * dx + (y - a[1]) * dy) / L2, tc = Math.max(0, Math.min(1, t)), d = Math.hypot(x - (a[0] + dx * tc), y - (a[1] + dy * tc));
  return { t: tc, hit: t > -0.08 && t < 1.08 && d < Math.max(12, Math.hypot(h[0] - a[0], h[1] - a[1]) * 1.2) }; } /* 카세트 볼륨 밀대: 홈 위 어디든 눌러 끌면 그 자리로 (형 2026-11-29) */
const onCdKnob = (x, y) => { if (deck === 'lp') return false; if (T3ON()) return false; /* TAPE 3은 +/− 단추 */ if (T2ON()) { if (!frontSeen(tape2.FY)) return false; const p = tape2.knobPos(), c = cdToScreen(p), e2 = cdToScreen([p[0] + TAPE2.KNOB_R, p[1], p[2]]); return !!(c && e2) && Math.hypot(x - c[0], y - c[1]) < Math.max(14, Math.hypot(e2[0] - c[0], e2[1] - c[1]) * 1.3); } if (CD2ON()) { if (cdModel === 3) return false; /* CD 3은 끌기 대신 +/− 단추 */ if (!frontSeen(CDX().FY)) return false; const p = CDX().knobPos(), c = cdToScreen(p), e2 = cdToScreen([p[0] + CDX().KNOB_R, p[1], p[2]]); return !!(c && e2) && Math.hypot(x - c[0], y - c[1]) < Math.max(14, Math.hypot(e2[0] - c[0], e2[1] - c[1]) * 1.3); } if (deck === 'cd' && !frontSeen(CD.Y0)) return false; if (deck === 'tape') { const r = tapeSlide(x, y); return !!(r && r.hit); } const K = deck === 'tape' ? TAPE : CD, fy = (K.KY ?? K.Y0) - (K.FKNOB_D || 0.018), c = cdToScreen([K.FKNOB[0], fy, K.FKNOB[1]]), e = cdToScreen([K.FKNOB[0] + K.FKNOB_R, fy, K.FKNOB[1]]); if (!c || !e) return false; const r = Math.max(14, Math.hypot(e[0] - c[0], e[1] - c[1]) * 1.3); return Math.hypot(x - c[0], y - c[1]) < r; }; /* 앞면 볼륨 노브 (형 2026-11-29): 오른쪽으로 끌면 크게, 왼쪽으로 끌면 작게 */
const onCdDisc = (x, y) => { if (deck === 'tape' || CD2ON()) return false; /* 카세트는 윗면 버튼으로만 */ const p = renderer.pick(x, y, CD.DISC_Z); return !!p && Math.hypot(p[0] - CD.D[0], p[1] - CD.D[1]) < CD.R * (CD.DS || 1); }; // 카세트: 창 쪽을 누르면 재생/잠시 멈춤
function cdPause() { const zone = (now && (now.selected || now.zone)) || ''; if (now && now.ok && now.state === 'playing') { post('/rl/control', { action: 'pause', zone }); now.state = 'paused'; } }
function cdPlayPause() { const w = where(), zone = (now && (now.selected || now.zone)) || '';
  if (w && now.state === 'playing') { cdPause(); return; }
  cdStop = false;
  if (w) { post('/rl/control', { action: 'play', zone }); now.state = 'playing'; nowAt = Date.now(); return; }
  playIdx(0, 0); }
function cdButton(i) { const w = where(), n = album ? album.tracks.length : 0; if (!n && i !== 2) return;
  if (i === 1) return cdPlayPause();
  if (i === 2) { cdPause(); cdStop = true; hold = null; return; }
  cdStop = false;
  if (i === 0) { const k = !w ? 0 : (w.pos > 3 ? w.idx : Math.max(0, w.idx - 1)); return playIdx(k, 0); }
  if (i === 3) { const k = !w ? 0 : Math.min(n - 1, w.idx + 1); return playIdx(k, 0); } }
const knobAng = (p) => Math.atan2(p[1] - CD.KNOB[1], p[0] - CD.KNOB[0]);
/* CD 3 옆면 볼륨 단추 (형 2026-12-07 '누르는 동안 주욱, 너무 급하지 않게'): 누르면 한 걸음, 0.35초 뒤부터 0.09초마다 1%씩 — 끝에서 끝까지 약 9초 */
function cd3VolHold(dir, pi) { const vi = volInfo(); snd(pi ? 't1key' : 'cd2key'); cdPress = { i: pi || (dir > 0 ? 5 : 6), until: Infinity }; let v = vol == null ? (vi ? (vi.value - vi.min) / ((vi.max - vi.min) || 1) : 0.5) : vol, t = 0;
  const step = () => { v = Math.max(0, Math.min(1, v + dir * 0.01)); if (vi) setVol01(v); }; step(); t = setTimeout(function go() { step(); t = setTimeout(go, 90); }, 350);
  const end = () => { clearTimeout(t); cdPress = { i: -1, until: 0 }; removeEventListener('pointerup', end, true); removeEventListener('pointercancel', end, true); }; addEventListener('pointerup', end, true); addEventListener('pointercancel', end, true); }
function setVol01(v01) { phoneVolNote(); const v = volInfo(); if (!v) return; vol = Math.max(0, Math.min(1, v01)); volHoldTill = Date.now() + 2500; volGoal = Math.round(v.min + vol * (v.max - v.min)); if (!volLoop) { volCur = v.value; volPump(); } cdMsg = { t: 'VOL ' + Math.round(vol * 100), until: Date.now() + 1500 }; }
// 카세트 문 (형 2026-12-01 "문 눌러서"): 닫힌 문 누르면 열림(재생 멈춤) · 열린 채 테이프 창 누르면 꺼냄 · 문테 누르면 닫힘 · 빈 문 누르면 테이프 넣고 닫힘
const tapeDoor = { open: false, has: true, d: 0, l: 0 }; if (location.port === '8800') window.__tapeDoor = tapeDoor; /* 시험 앱에서만: 문 확인용 */
function inQuad(x, y, q) { let s = 0; for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4], c = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]); if (c !== 0) { if (s && Math.sign(c) !== s) return false; s = Math.sign(c); } } return true; }
function tapeDoorAt(x, y) { if (T3ON()) { if (deck !== 'tape') return null; const sc = (k) => { const q = tape3.doorQuad(k).map(cdToScreen); return q.every(Boolean) ? q : null; }; const dq = sc('door'); if (dq && inQuad(x, y, dq)) return 'door'; if (tapeDoor.open) { const bq = sc('bay'); if (bq && inQuad(x, y, bq)) return tapeDoor.has ? 'tape' : 'door'; } return null; } /* TAPE 3: 문은 윗면 — 열리면 칸을 눌러 테이프 빼고 넣기 */ const TR = T2ON() ? tape2 : tape; if (deck !== 'tape' || !TR || !TR.doorQuad || !frontSeen(T2ON() ? tape2.FY : TAPE.KY)) return null; const sc = (k) => { const q = TR.doorQuad(k).map(cdToScreen); return q.every(Boolean) ? q : null; };
  const dq = sc('door'); if (!dq || !inQuad(x, y, dq)) return null; if (tapeDoor.open && tapeDoor.has) { const wq = sc('win'); if (wq && inQuad(x, y, wq)) return 'tape'; } return 'door'; }
function tapeDoorTap(k) { const T = tapeDoor;
  if (!T.open) { if (where() && now.state === 'playing') cdButton(2); T.open = true; return; }
  if (!T.has) { T.has = true; T.shut = true; return; } /* 넣고 나서 닫힘 */
  if (k === 'tape') { T.has = false; return; }
  T.open = false; }
// 재생·앞뒤 곡을 누르면 문이 닫히면서 재생 — 빈 자리면 테이프를 넣고 닫음 (형 2026-12-03: CD 2 뚜껑과 같은 동작)
function tapeShut() { const T = tapeDoor; if (deck !== 'tape' || tapeReady() || (T2ON() && tape2S.off)) return; clearTimeout(T.tm); if (T.has && T.l < 0.5) { T.open = false; T.shut = false; } else { T.open = true; T.has = true; T.shut = true; } }
// TAPE 고르면 (형 2026-12-01): 빈 문이 열리고 → 테이프가 꽂히고 → 문이 닫힘
const liveNow = () => { const w = where(); return !!(w && now && now.state === 'playing'); };   /* 음악 나오는 중 (형 2026-12-04): 다른 기기로 바꾸면 시작 장면·효과음 없이 바로 재생 상태 */
function tapeIntro() { const T = tapeDoor, t2 = T2ON(); T.seen = true; Object.assign(T, { open: false, has: false, shut: false, d: 0, l: 1 }); clearTimeout(T.tm); clearTimeout(T.tm2);
  if (liveNow()) { Object.assign(T, { has: true, d: 0, l: 0, _pd: null, _pl: null }); tape2S.off = false; return; }
  if (t2) { tape2S.off = true; T.tm2 = setTimeout(() => { if (T2ON()) { tape2S.off = false; powerSnd(true, true); } }, 300); } /* TAPE 2 (형 2026-12-02): 전원 레버가 먼저 켜지고(미터 불) → EJECT 눌려 열림 */
  T.tm = setTimeout(() => { if (T2ON()) { cdPress = { i: 0, until: Date.now() + 320 }; snd('t2key', true); } T.open = true; T.has = true; T.shut = true; }, t2 ? 1000 : 350); }
// CD 고르면 (형 2026-12-01): 빈 자리(픽업 보임) → 판이 내려앉고 → 누름쇠가 내려앉음
const cdLoad = { t0: -1e9 }, lpLoad = { t0: -1e9 }, rIntro = { t0: -1e9 }, dIntro = { t0: -1e9 }, tIntro = { t0: -1e9 };
// TV 고르면 (형 2026-12-01): 브라운관이 켜지며 가로줄이 펴지고 → 화면조정(색 막대)으로 대기. 소리·영상은 빨간 단추나 채널로
function tvIntroAt() { if (tvS.on || !tIntro.keep) return null; const b = (performance.now() - tIntro.t0 - 300) / 700; return { boot: 0, test: 0 }; }   /* 처음 고르면: 화면조정 없이 꺼진 볼록 화면 그대로 (형 2026-12-06). TV 2는 화면에 재생 단추 */
// RADIO 2 고르면 (형 2026-12-01): 화면 백라이트가 켜지며 DIGITAL RADIO → STANDBY로 대기. 소리는 ⏻로
function dabIntroAt() { if (tuner.on || !dIntro.keep || (window.__rdExtOn && window.__rdExtOn())) return null; /* Roon·Apple 방송 중엔 대기 글자 대신 그 방송 */ const t = performance.now() - dIntro.t0; return { lit: 0.85 * Math.max(0, Math.min(1, t / 600)), msg: t < 1700 ? 'DIGITAL RADIO' : 'STANDBY' }; }
// RADIO 1 고르면 (형 2026-12-01): 눈금창 불이 천천히 켜지고 → 바늘이 왼쪽 끝 → 오른쪽 끝 → 지금 방송 자리로. 소리·방송은 그대로 (보이는 것만)
function radioIntroAt() { const t = performance.now() - rIntro.t0; if (t < 0 || t > 3400) return null; const io = (u) => { u = Math.max(0, Math.min(1, u)); return u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) ** 2; }, f0 = tuner.f;
  const f = t < 700 ? f0 : t < 1500 ? f0 + (87.5 - f0) * io((t - 700) / 800) : t < 2700 ? 87.5 + 20.5 * io((t - 1500) / 1200) : 108 + (f0 - 108) * io((t - 2700) / 700);
  const sig = Math.max(0, ...tuner.list.map((x) => Math.exp(-(((f - x.f) / 0.18) ** 2)))); /* 방송 자리를 지날 때 마법의 눈이 잠깐 오므라듦 */
  return { f, glow: Math.max(tuner.on ? 1 : 0, Math.min(1, t / 700)), sig }; }
// LP 고르면 (형 2026-12-01): 빈 플래터(매트) → 판이 내려와 스핀들에 꽂힘 — 바늘이 판 위에 있을 땐(재생 중) 안 함
function lpUp() { const u = Math.max(0, Math.min(1, (performance.now() - lpLoad.t0 - 400) / 1000)); return 0.32 * (1 - u) ** 3; }
function cdIntro() { cdLoad.seen = true; if (liveNow()) { cdLoad.t0 = -1e9; cd1Off = false; cd2S.open = false; cd2S.off = false; cd2S.l = 0; return; } cdLoad.t0 = performance.now(); }
function cdDrop() { const t = performance.now() - cdLoad.t0, e = (u) => { u = Math.max(0, Math.min(1, u)); return 1 - (1 - u) ** 3; };
  return { discUp: 0.24 * (1 - e((t - 400) / 900)), puckUp: 0.30 * (1 - e((t - 1250) / 750)) }; }
let cd1Off = false;   /* CD 1 전원 (형 2026-12-01) */
const tapeReady = () => (deck !== 'tape' || (!tapeDoor.open && tapeDoor.has)) && !(CD2ON() && (cd2S.open || cd2S.off)) && !(deck === 'cd' && !CD2ON() && cd1Off) && !(T2ON() && tape2S.off); /* CD 2는 전원 켜고 뚜껑 닫혔을 때만 재생 */
function cd2LidAt(x, y) { if (!CD2ON()) return false; const q = CDX().lidQuad().map(cdToScreen); return q.every(Boolean) && inQuad(x, y, q); }
function cdDown(e) {
  if (deck === 'tv') return tvDown(e);
  if (deck === 'radio') return radioDown(e);
  if (deck === 'dab') return dabDown(e);
  const b = cdBtnAt(e.clientX, e.clientY); if (b >= 0 && T2ON()) { /* TAPE 2 건반: EJECT · REW · PLAY · FF · PAUSE · STOP */ if (b >= 7) { if (b === 7) tape2S.sel = !tape2S.sel; else if (b === 8) tape2S.nr = !tape2S.nr; else tape2S.inp = !tape2S.inp; tickSnd(); return true; } /* TAPE·NR·INPUT: 소리엔 영향 없이 돌아가기만 (형 2026-12-02: 재미로) */ if (b === 6) { tape2S.off = !tape2S.off; powerSnd(!tape2S.off); if (tape2S.off && where() && now.state === 'playing') cdButton(2); return true; } cdPress = { i: b, until: Date.now() + 300 }; snd(['t2key', 't2wind', 't2play', 't2wind', 't2pause', 't2stop'][b]); const pl = where() && now.state === 'playing';
    if (b === 0) { const T = tapeDoor; if (!T.open && where() && !cdStop) cdButton(2); T.open = !T.open; T.shut = false; } /* EJECT: 멈추고 받침 열기/닫기 */ else if (b >= 1 && b <= 3) { if (!tape2S.off) { tapeShut(); if (b !== 2 || !pl) cdButton(b === 1 ? 0 : b === 2 ? 1 : 3); } } else if (b === 4) { if (tapeReady()) cdButton(1); } else if (b === 5) cdButton(2); return true; }
  if (b >= 0 && T3ON()) { if (b >= 10) { cd3VolHold(b === 10 ? 1 : -1, b); return true; } cdPress = { i: b, until: Date.now() + 260 }; snd('t1key'); if (b === 5) { if (where() && !cdStop) cdButton(2); else tapeDoorTap('door'); } else { tapeShut(); cdButton(b === 1 ? 0 : b === 2 ? 1 : 3); } return true; } /* TAPE 3 (형 2026-12-07): ■⏏ = 멈춤, 멈춘 뒤 한 번 더 = 문 열림 · ▶ = 재생/잠시 멈춤 */
  if (b === 5 || b === 6) { cd3VolHold(b === 5 ? 1 : -1); return true; } /* CD 3 볼륨: 누르는 동안 계속 */ if (b >= 0) { cdPress = { i: b, until: Date.now() + 180 }; if (b !== 4) snd(deck === 'tape' ? 't1key' : CD2ON() ? 'cd2key' : 'cd1key'); if (b === 4) { let off; if (CD2ON()) off = cd2S.off = !cd2S.off; else off = cd1Off = !cd1Off; powerSnd(!off); if (off && where() && now.state === 'playing') cdButton(2); return true; } /* CD 2 전원 */ if (b !== 2 && CD2ON() && cd2S.open && !cd2S.off) { cd2S.open = false; cdLoad.t0 = -1e9; } /* CD 2: 뚜껑이 열린 채 재생·앞뒤 곡을 누르면 뚜껑이 닫히면서 재생 (형 2026-12-03: 눌러도 안 먹음) */ if (b !== 2 && deck === 'tape') { tapeShut(); cdButton(b); return true; } if (b === 2 || tapeReady()) cdButton(b); return true; } /* 누르면 잠깐 들어감 · 카세트는 문 닫히고 테이프 있을 때만 재생 */
  const tapT = (act) => { drag = { type: 'cdtap', act, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY }; return true; }; /* 뚜껑·문: 떼는 순간 동작, 끌면 FREE 돌리기 (형 2026-12-05: CD 2는 윗면이 거의 뚜껑이라 FREE가 안 먹음) */
  { const k = tapeDoorAt(e.clientX, e.clientY); if (k) { if (T2ON()) { const T = tapeDoor; if (!T.open) return false; return tapT(() => { if (k === 'tape') T.has = false; else if (!T.has) T.has = true; }); } /* TAPE 2 (형 2026-12-02): 받침은 EJECT로만 열고 닫음 — 열려 있을 때 테이프만 빼고 넣기 */ return tapT(() => tapeDoorTap(k)); } }
  if (cd2LidAt(e.clientX, e.clientY)) return tapT(() => { if (!cd2S.open && where() && now.state === 'playing') cdButton(2); cd2S.open = !cd2S.open; snd(cd2S.open ? 'lidOpen' : 'lidClose'); cdLoad.t0 = -1e9; }); /* CD 2 뚜껑: 누르면 열고 닫음 (열면 멈춤) */
  if (deck === 'tape' && !T2ON() && volInfo() && onCdKnob(e.clientX, e.clientY)) { drag = { type: 'slide' }; setVol01(tapeSlide(e.clientX, e.clientY).t); canvas.style.cursor = 'grabbing'; return true; }
  if (volInfo() && onCdKnob(e.clientX, e.clientY)) { const vi = volInfo(), K = CD, v = vol == null ? (vi ? (vi.value - vi.min) / ((vi.max - vi.min) || 1) : 0.5) : vol; knobDrag('knob', T2ON() ? tape2.knobPos() : CD2ON() ? CDX().knobPos() : [K.FKNOB[0], (K.KY ?? K.Y0) - (K.FKNOB_D || 0.018), K.FKNOB[1]], { v, v0: v }); return true; } /* 돌린 각도로 */
  if (onCdDisc(e.clientX, e.clientY)) { drag = { type: 'cdtap', x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY }; return true; }
  return false; }
function cdHover(x, y) { if (deck === 'tv') return tvAt(x, y) ? 'pointer' : 'grab'; if (deck === 'radio') return radioLow(x, y) != null ? 'pointer' : 'grab'; if (deck === 'dab') return dabAt(x, y) ? 'pointer' : 'grab'; return cdBtnAt(x, y) >= 0 || onCdDisc(x, y) || tapeDoorAt(x, y) ? 'pointer' : volInfo() && onCdKnob(x, y) ? 'grab' : 'grab'; }
// ---------- 탁상 라디오 조작 (형 2026-11-30) ----------
// 탁상 라디오 조작 (형 2026-11-30 다시: 기능이 먼저) — 큰 자리를 좌우로 끔
//   눈금창 = 손가락 띠: 누른 채 좌우로 끌면 바늘이 손가락 밑을 따라오고, 떼면 가장 가까운 방송에 맞춤
//   아래 띠 왼쪽 1/3 = 볼륨(오른쪽으로 끌면 크게, 누르기만 하면 켜기/끄기) · 오른쪽 1/3 = 튜닝(좌우로 끌기) · 가운데 = 켜기/끄기
function radioLine(x, y, zc, zTop, yp, loose) { const I0 = RADIO.X0 + RADIO.WALL, I1 = RADIO.X1 - RADIO.WALL, a = cdToScreen([I0, yp, zc]), b = cdToScreen([I1, yp, zc]), h = cdToScreen([I0, yp, zTop]); if (!a || !b || !h) return null;
  const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1, t = ((x - a[0]) * dx + (y - a[1]) * dy) / L2, d = Math.hypot(x - (a[0] + dx * t), y - (a[1] + dy * t));
  if (!loose && !(t > -0.02 && t < 1.02 && d < Math.max(14, Math.hypot(h[0] - a[0], h[1] - a[1]) * 1.15))) return null; return I0 + Math.max(0, Math.min(1, t)) * (I1 - I0); }
function radioDial(x, y, loose) { const D = RADIO.DIAL, px = radioLine(x, y, (D[1] + D[3]) / 2, D[3], radio.FY + 0.009, loose); if (px == null) return null; const t = (px - radioFx(87.5)) / (radioFx(108) - radioFx(87.5)); if (!loose && (t < -0.06 || t > 1.06)) return null; return 87.5 + Math.max(0, Math.min(1, t)) * 20.5; }
function radioLow(x, y) { return radioLine(x, y, RADIO.KZ, RADIO.DIAL[1], radio.FY, false); }
// 형 2026-11-30 (세 번째): 노브·창 만지기 없앰 — 왼쪽 가로 볼륨 밀대, 오른쪽 ◀◀ ▶▶ 채널 버튼, 가운데 표시등 = 켜기/끄기, 오른쪽 목록 = 그 방송
let rPress = null;
function radioVolAt(px) { const R = RADIO; return Math.max(0, Math.min(1, (px - R.SLD[0] - R.CAP_W / 2) / (R.SLD[1] - R.SLD[0] - R.CAP_W))); }
function radioSeek(dir) { const a = tuner.next(dir, tuner.f) ?? (dir > 0 ? Math.min(...tuner.list.map((s) => s.f)) : Math.max(...tuner.list.map((s) => s.f))); /* 끝에서는 반대쪽 끝으로 */ tuner.tune(a); if (!tuner.on) tuner.power(true); radioHud(); }
// 빼는 안테나 (형 2026-11-30): 막대를 잡고 막대 방향으로 끌면 늘어나고 줄어듦, 옆으로 끌면 좌우로 기울어짐 — 보는 재미용
// 형 2026-12-01: 360° — 밑동 축으로 빙 돌고(sp) 관절에서 눕힘(tl). 잡은 자리가 손가락을 따라옴, 위쪽 끝을 잡으면 막대 방향으로 늘이고 줄임
const antSt = (() => { const d = { dab: { ext: 1 }, radio: { ext: 1 } }; try { const v = JSON.parse(localStorage.getItem('alListenAnt') || 'null'); if (v) for (const k of ['dab', 'radio']) if (v[k] && isFinite(v[k].ext)) { d[k].ext = +v[k].ext; if (isFinite(v[k].sp) && isFinite(v[k].tl)) { d[k].sp = +v[k].sp; d[k].tl = +v[k].tl; } } } catch (e) {} return d; })();
const antA = (k, r) => { const s = antSt[k]; if (s.sp == null && r && r.antDef) Object.assign(s, r.antDef()); return s; };
function antDown(e, r, k) { if (!r || !r.antSeg) return false; const s = antA(k, r), [a, b] = r.antSeg(s, s.ext), pa = cdToScreen(a), pb = cdToScreen(b); if (!pa || !pb) return false;
  const dx = pb[0] - pa[0], dy = pb[1] - pa[1], L2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((e.clientX - pa[0]) * dx + (e.clientY - pa[1]) * dy) / L2)); if (Math.hypot(e.clientX - (pa[0] + dx * t), e.clientY - (pa[1] + dy * t)) > 12) return false;
  drag = { type: 'ant', k, r, x: e.clientX, y: e.clientY, t: Math.max(0.25, t), tip: t > 0.75 }; canvas.style.cursor = 'grabbing'; return true; }
function antMove(e) { const s = antSt[drag.k], r = drag.r, d = [e.clientX - drag.x, e.clientY - drag.y]; drag.x = e.clientX; drag.y = e.clientY;   // 움직일 때마다 지금 상태 기준으로 다시 계산
  const at = (sp, tl, ext) => { const [a, b] = r.antSeg({ sp, tl }, ext); return cdToScreen(a.map((v, i) => v + (b[i] - v) * drag.t)); };
  const h = 0.01, p0 = at(s.sp, s.tl, s.ext), ps = at(s.sp + h, s.tl, s.ext), pt = at(s.sp, s.tl + h, s.ext), de = s.ext > 0.95 ? -h : h, pe = at(s.sp, s.tl, s.ext + de); if (!p0 || !ps || !pt || !pe) return;
  const J = [[(ps[0] - p0[0]) / h, (pt[0] - p0[0]) / h, (pe[0] - p0[0]) / de], [(ps[1] - p0[1]) / h, (pt[1] - p0[1]) / h, (pe[1] - p0[1]) / de]], lim = Math.abs(s.tl) >= 1.499, W = [1, lim ? 0.05 : 1, drag.tip ? 1 : 0]; /* 끝까지 눕힌 뒤엔 빙 도는 쪽으로 (몸통 속으로 못 들어감) */
  // 최소로 움직이는 답: x = W·Jᵀ·(J·W·Jᵀ + λ)⁻¹·d (곧게 선 자리처럼 한쪽이 안 움직이는 자리에서도 튀지 않게 λ)
  const M = [0, 1].map((a) => [0, 1].map((b) => J[a][0] * W[0] * J[b][0] + J[a][1] * W[1] * J[b][1] + J[a][2] * W[2] * J[b][2] + (a === b ? 400 : 0))), det = M[0][0] * M[1][1] - M[0][1] * M[1][0]; if (Math.abs(det) < 1e-9) return;
  const y = [(M[1][1] * d[0] - M[0][1] * d[1]) / det, (M[0][0] * d[1] - M[1][0] * d[0]) / det], x = [0, 1, 2].map((c) => Math.max(-0.15, Math.min(0.15, W[c] * (J[0][c] * y[0] + J[1][c] * y[1]))));
  s.sp = (s.sp + x[0]) % (2 * Math.PI); s.tl = Math.max(-1.5, Math.min(1.5, s.tl + x[1])); s.ext = Math.max(0.12, Math.min(1, s.ext + x[2])); }
function antSave() { try { localStorage.setItem('alListenAnt', JSON.stringify(antSt)); } catch (e) {} }
function radioDown(e) { tuneTo = null; if (antDown(e, radio, 'radio')) return true; const px = frontSeen(radio.FY) ? radioLow(e.clientX, e.clientY) : null; if (px == null) return false; rIntro.t0 = -1e9; rIntro.keep = false; /* 조작부를 만질 때만 소개 장면 그만 (형 2026-12-01: 화면 돌리려고 눌러도 꺼지던 것) */ const R = RADIO;
  if (px >= R.SLD[0] - 0.006 && px <= R.SLD[1] + 0.006) { drag = { type: 'rvol' }; radioSetVol(radioVolAt(px)); canvas.style.cursor = 'ew-resize'; return true; }
  const kz = (R.KEY_Z[0] + R.KEY_Z[1]) / 2, bi = R.BTN.findIndex(([a, b]) => { const c = cdToScreen([(a + b) / 2, radio.FY - R.BTN_D, kz]), l = cdToScreen([a - 0.003, radio.FY - R.BTN_D, kz]), u = cdToScreen([(a + b) / 2, radio.FY - R.BTN_D, R.KEY_Z[1] + 0.003]); return c && l && u && Math.abs(e.clientX - c[0]) <= Math.abs(c[0] - l[0]) && Math.abs(e.clientY - c[1]) <= Math.max(10, Math.abs(c[1] - u[1])); }); /* 형 12/11 전원 단추: 단추마다 화면 자리로 잼 (앞판 선으로 재면 왼쪽일수록 어긋남) */ if (bi >= 0) { rPress = { i: bi, until: Date.now() + 180 }; snd(bi === 2 ? 'radkey' : tuner.on ? 'radkey' : 'onRad'); if (bi === 2) radioPower(); else { if (window.__rdExtOn && window.__rdExtOn()) window.__rdExtStop(); radioSeek(bi ? 1 : -1); } drag = { type: 'rbtn' }; return true; }
  if (Math.abs(px) < R.WSX + 0.012) { drag = { type: 'rwheel', x0: e.clientX, f0: tuner.f, moved: false }; canvas.style.cursor = 'ew-resize'; return true; } /* 가운데 휠: 좌우로 쓸어 튜닝 (형 2026-11-30 그림) */
  return false; }
function radioSetVol(v) { if (window.__rdExtVol && window.__rdExtVol(v)) { tuner.vol = Math.max(0, Math.min(1, v)); radioHud(); return; } /* 형 12/11 'Roon 나오는데 라디오 볼륨 올리니 우리 라디오가 켜져 겹침': Roon·Apple 방송 중엔 밀대가 그쪽 볼륨 */ tuner.setVol(Math.max(0, Math.min(1, v))); radioHud(); } /* 형 12/11 '볼륨이 꺼져야 전원도 꺼지니 켜면 무조건 우리 것 → 충돌': 밀대는 소리 크기만, 켜고 끄기는 전원 단추 */
function radioPower() { const ext = window.__rdExtOn && window.__rdExtOn(); if (tuner.on || ext) { tuneTo = null; if (tuner.on) tuner.power(false); if (ext) window.__rdExtStop(); powerSnd(false); } else if (window.__discPower && window.__discPower()) { powerSnd(true); } /* 형 12/12 '내 AP Discovery가 첫 시작으로': Apple Music 로그인돼 있으면 전원 = Discovery, 아니면 아래 FM */ else { const s = tuner.station(); if (!s) tuner.tune(tuner.list[0].f); tuner.power(true); tuner.setVol(tuner.vol); powerSnd(true); } radioHud(); } /* 형 12/11 전원 단추: 뭐든 나오면 다 끔, 아무것도 안 나오면 우리 FM 켬 */
function radioMove(e) { if (drag.type === 'rwheel') { const dx = e.clientX - drag.x0, STEP = 26; drag.last = drag.last || 0; /* 딸깍: 26px마다 방송 한 칸 (형 2026-11-30) */
    while (dx - drag.last >= STEP || drag.last - dx >= STEP) { const dir = dx > drag.last ? 1 : -1; drag.last += dir * STEP; snd('detent'); const from = tuneTo != null ? tuneTo : tuner.f, a = tuner.next(dir, from); if (a != null) { tuneTo = a; if (window.__rdExtOn && window.__rdExtOn()) window.__rdExtStop(); if (!tuner.on) { if (tuner.vol < 0.05) tuner.setVol(0.5); tuner.power(true); } } } radioHud(); return; } /* 다이얼로 우리 방송 고르면 Roon·Apple 끔 */ if (drag.type !== 'rvol') return; const px = radioLine(e.clientX, e.clientY, RADIO.KZ, RADIO.DIAL[1], radio.FY, true); if (px != null) radioSetVol(radioVolAt(px)); }
function radioUp() {}
// 디지털 라디오 조작 (형 2026-11-30): 버튼 셋(⏻ ◀ ▶) 누르면 바로, 큰 노브는 좌우로 끌기·스크롤 = 볼륨
let dPress = null, dabMute = 0;
function dabAt(x, y) { if (!dab) return null; const near = (P, r) => { const c = cdToScreen(P), e = cdToScreen([P[0] + r, P[1], P[2]]); return c && e && Math.hypot(x - c[0], y - c[1]) < Math.max(14, Math.hypot(e[0] - c[0], e[1] - c[1]) * 1.3); };
  for (let i = 0; i < 4; i++) if (near(dab.btnPos(i), DAB.BTN_R)) return 'b' + i; if (near(dab.knobPos(), DAB.KNOB_R)) return 'knob'; return null; }
function dabVol(v) { v = Math.max(0, Math.min(1, v)); if (window.__rdExtVol && window.__rdExtVol(v)) { tuner.vol = v; radioHud(); return; } if (!tuner.on && v > 0.02) { const s = tuner.station(); if (!s) tuner.tune(tuner.list[0].f); tuner.power(true); powerSnd(true); } { const n = Math.round(v * 24); if (n !== dabVol.n) { if (dabVol.n != null) snd('dabtick'); dabVol.n = n; } } tuner.setVol(v); radioHud(); }
function dabDown(e) { tuneTo = null; if (antDown(e, dab, 'dab')) return true; const h = frontSeen(dab.FY) ? dabAt(e.clientX, e.clientY) : null; if (!h) return false; dIntro.keep = false; /* 버튼·노브를 만질 때만 대기 화면 끝 (형 2026-12-01: 화면 돌리려고 눌러도 꺼지던 것) */
  if (h === 'knob') { knobDrag('dknob', dab.knobPos(), { v0: (() => { try { const x = window.__rdExtInfo && window.__rdExtInfo(); return x ? x.vol : tuner.vol; } catch (e) { return tuner.vol; } })() }); return true; } /* 돌린 각도로 */
  const i = +h[1]; dPress = { i, until: Date.now() + 180 }; drag = { type: 'dbtn' }; snd(i && i !== 3 && !tuner.on ? 'onDab' : 'dabkey');
  const xOn = window.__rdExtOn && window.__rdExtOn(); /* 형 12/11 '전원 오프인데 애플뮤직 나옴': Roon·Apple 방송도 이 단추들로 */
  if (xOn && (i === 0 || i === 3)) { window.__rdExtStop(); if (tuner.on) tuner.power(false); powerSnd(false); }
  else if (i === 0) { if (tuner.on && tuner.hold) tuner.pause(false); /* 멈춘 상태면 ⏻ = 다시 틀기 */ else { if (!tuner.on) { const s = tuner.station(); if (!s) tuner.tune(tuner.list[0].f); } powerSnd(tuner.power()); } }
  else if (i === 3) { if (tuner.on) tuner.pause(true); } /* ■ = 무조건 멈춤 (화면은 켜둔 채 소리만). 다시 듣기는 ⏻·◀ ▶·목록 (형 2026-11-30) */
  else { if (xOn) window.__rdExtStop(); const dir = i === 1 ? -1 : 1, a = tuner.next(dir, tuner.f) ?? (dir > 0 ? Math.min(...tuner.list.map((s) => s.f)) : Math.max(...tuner.list.map((s) => s.f))); tuner.tune(a); if (!tuner.on) tuner.power(true); } /* 디지털은 바로 그 방송 (바늘 미끄러짐·잡음 없이) */
  radioHud(); return true; }

// ---------- 앤틱 TV (형 2026-11-30): 유튜브 음악 채널 10곳 (클래식 5 · 그 밖 5) ----------
//   오른쪽 위 큰 다이얼 = 채널(누르면 다음, 좌우로 끌거나 스크롤하면 한 칸씩) · 아래 작은 다이얼 = 소리(좌우로 끌기·스크롤)
//   빨간 단추 = 켜기/끄기 · 은색 단추 = 다음 영상 · 오른쪽 목록을 눌러도 그 채널로
let tvO = null, TVCH = [], tvPress = null, tvSaved = null, tvWheelAcc = 0; const tvS = { on: false, ch: 0, vol: 0.5, bootAt: 0, tuneAt: 0 };
try { const v = +localStorage.getItem('alListenTvCh'); if (v >= 0 && v < 12) tvS.ch = v; /* 11번 = 내 영상, 12번 = Apple Music */ } catch (e) {}
const tvMine = () => !!(TVCH[tvS.ch] && TVCH[tvS.ch].file); /* 내 영상 칸 (형 2026-12-06) */ const tvAm = () => !!(TVCH[tvS.ch] && TVCH[tvS.ch].amv);
const tvDead = () => !!(tvO && !tvMine() && !tvO.playing && (tvO.dead || (!tvO.needTap && !(tvAm() && tvO.amNeed) && Date.now() - tvS.tuneAt > (tvAm() ? 15000 : 8000)))); /* 채널 안 나옴: 영상이 하나도 안 열리거나 8초 넘게 안 뜸 */
const stripKey = () => (deck === 'tv' ? 'tv' : RAD() ? 'radio' : 'tracks');
if (tvR) fetch('./tv/channels.json?v=t4').then((r) => r.json()).then((d) => { TVCH = d.concat([{ name: 'My Videos', genre: 'Your files', file: true, videos: [] }, { name: 'Apple Music', genre: 'Music videos', amv: true, videos: [] }]); /* 맨 끝 = Apple Music 뮤직비디오 (형 2026-12-08) */ /* 마지막 칸 = 그 기기에 저장된 영상 (형 2026-12-06) */ tvO = new TvOverlay(TVCH); window.__tv = { o: tvO, S: tvS }; if (deck === 'tv') { tvO.preload(); if (tvSaved) tvInfo(true); buildStrip(); } }) /* 음반 정보를 먼저 챙긴 뒤에만 (setDeck이 챙김) */.catch((e) => console.error(e));
function tvAt(x, y) { if (!tvR) return null; const near = (P, r, k) => { const c = cdToScreen(P), e = cdToScreen([P[0] + r, P[1], P[2]]); return c && e && Math.hypot(x - c[0], y - c[1]) < Math.max(14, Math.hypot(e[0] - c[0], e[1] - c[1]) * k); };
  const K = tvModel === 2 ? TV2 : TV; if (tvModel !== 2) for (let i = 0; i < 2; i++) if (near(tvR.btnPos(i), K.BTN_R, tvModel === 2 ? 2.2 : 1.6)) return 'b' + i; if (near(tvR.chPos(), K.CH_R, 1.05)) return 'ch'; if (near(tvR.volPos(), K.VOL_R, 1.05)) return 'vol'; return null; }
function tvPower(on) { if (!tvO) return; tvS.on = on; if (on) { tvS.bootAt = Date.now(); tvS.tuneAt = Date.now() + 700; tvO.power(true); tvO.tune(tvS.ch); tvO.setVol(tvS.vol); } else tvO.power(false); tvHud(); }
function tvTune(i) { const n = TVCH.length || 10; tvS.ch = ((i % n) + n) % n; try { localStorage.setItem('alListenTvCh', tvS.ch); } catch (e) {} if (!tvS.on) { tvPower(true); powerSnd(true); if (tvModel === 2 && tvS.vol < 0.05) tvSetVol(0.3); } /* 채널을 돌리면 저절로 켜짐 */ else if (tvO) { tvS.tuneAt = Date.now(); tvO.tune(tvS.ch); } tvHud(); }
function tvSetVol(v) { if (PHONE) phoneVolNote(); tvS.vol = Math.max(0, Math.min(1, v)); if (tvO) tvO.setVol(tvS.vol); tvHud(); }
const tvDialSnd = () => { if (tvS.on) snd(tvModel === 2 ? 'tv2dial' : 'tvdial'); }; /* 꺼져 있을 땐 켜지는 소리가 대신 */
function tvDown(e) { const h = frontSeen(tvR.FY) ? tvAt(e.clientX, e.clientY) : null; if (!h) return false; tIntro.keep = false; /* 만지면 대기 화면 끝 */
  if (h === 'ch' || h === 'vol') { const c = cdToScreen(h === 'ch' ? tvR.chPos() : tvR.volPos()); drag = { type: h === 'ch' ? 'tch' : 'tvol', cx: c ? c[0] : e.clientX, cy: c ? c[1] : e.clientY, a0: null, acc: 0, moved: false, v0: tvS.vol }; canvas.style.cursor = 'grabbing'; return true; } /* 노브를 빙 돌린 각도로 (형 2026-11-30: 좌우만 보면 돌리다 거꾸로 감) */
  const i = +h[1]; tvPress = { i, until: Date.now() + 180 }; drag = { type: 'tbtn' };
  if (i === 0) { tvPower(!tvS.on); powerSnd(tvS.on); } else if (tvS.on && tvO) { snd('tvkey'); tvS.tuneAt = Date.now(); tvO.next(); tvHud(); } else { tvPower(true); powerSnd(true); }
  return true; }
// TV 2 = 요즘 기기라 화면도 누름 (형 2026-12-04): 화면을 톡 누르면 가운데에 이전 · 재생/멈춤 · 다음, 3초 뒤 사라짐. 끌면 예전처럼 돌려 보기
const tvUi = { el: null, at: 0, q: null, d: null };
const tvUiOff = () => { tvUi.at = 0; if (tvUi.el) tvUi.el.classList.remove('on'); };
function tvUiMake() { if (tvUi.el) return tvUi.el; const d = tvUi.el = document.createElement('div'); d.className = 'tvui';
  d.innerHTML = '<button data-a="prev" aria-label="Previous"><svg viewBox="0 0 24 24"><path d="M19 5v14L9 12zM5 5h2.6v14H5z"/></svg></button><button data-a="play" aria-label="Play"><svg viewBox="0 0 24 24"><path class="pl" d="M8 4.5v15L20 12z"/><path class="pa" d="M6.5 5h4v14h-4zM13.5 5h4v14h-4z"/></svg></button><button data-a="next" aria-label="Next"><svg viewBox="0 0 24 24"><path d="M5 5v14l10-7zM16.4 5H19v14h-2.6z"/></svg></button>';
  (tvO ? tvO.wrap : canvas).after(d);
  d.addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (!b || !tvO) return; tvUi.at = Date.now(); tIntro.keep = false; const a = b.dataset.a;
    if (!tvS.on) { tvPower(true); powerSnd(true); if (tvS.vol < 0.05) tvSetVol(0.3); return; } /* 꺼져 있으면 무엇을 눌러도 켜고 재생 */
    if (a === 'play') tvO.toggle(); else { tvS.tuneAt = Date.now(); if (a === 'next') tvO.next(); else tvO.prev(); } tvHud(); });
  return d; }
function tvUiTick(q) { const d = tvUi.el; tvUi.q = q; if (!d) return; const on = tvModel === 2 && !!q && tvUi.at && Date.now() - tvUi.at < 3000 && !(tvO && tvO.needTap); d.classList.toggle('on', !!on); if (!on) { tvUi.at = 0; return; }
  const cx = (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, cy = (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4, w = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]), s = Math.max(40, Math.min(72, w * 0.15));
  d.style.left = cx + 'px'; d.style.top = cy + 'px'; d.style.setProperty('--s', s + 'px'); d.classList.toggle('playing', tvS.on && !!tvO && tvO.playing && !tvO.paused); }
function tvInScr(x, y) { const q = tvUi.q; if (!q) return false; for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; if ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) < 0) return false; } return true; }
canvas.addEventListener('pointerdown', (e) => { tvUi.d = deck === 'tv' && tvModel === 2 && e.isPrimary && e.button === 0 && frontSeen(tvR.FY) && !tvAt(e.clientX, e.clientY) && tvInScr(e.clientX, e.clientY) ? [e.clientX, e.clientY, Date.now()] : null; });
canvas.addEventListener('pointerup', (e) => { const d = tvUi.d; tvUi.d = null; if (!d || Math.hypot(e.clientX - d[0], e.clientY - d[1]) > 9 || Date.now() - d[2] > 500) return; tvUiMake(); if (tvUi.at) tvUiOff(); else tvUi.at = Date.now(); });
// 노브 돌림: 노브 가운데 기준 각도 변화 (시계 방향 = +) — 형 2026-11-30: 좌우만 보면 빙 돌릴 때 거꾸로 감
function turnDelta(e) { const vx = e.clientX - drag.cx, vy = e.clientY - drag.cy; if (Math.hypot(vx, vy) < 10) return 0; /* 가운데 너무 가까우면 각도가 튐 */
  const a = Math.atan2(vy, vx); if (drag.a0 == null) { drag.a0 = a; return 0; } let da = a - drag.a0; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI; drag.a0 = a; return da; }
function knobDrag(type, P, extra) { const c = P && cdToScreen(P); drag = Object.assign({ type, cx: c ? c[0] : 0, cy: c ? c[1] : 0, a0: null, acc: 0, moved: false }, extra); canvas.style.cursor = 'grabbing'; }
function tvMove(e) { const da = turnDelta(e); if (!da) return;
  if (drag.type === 'tvol') { drag.v0 = Math.max(0, Math.min(1, drag.v0 + da / (5 / 3 * Math.PI))); drag.moved = true; tvSetVol(drag.v0); if (tvModel === 2 && drag.v0 < 0.02 && tvS.on) { tvPower(false); powerSnd(false); } return; } /* TV 2: 볼륨을 끝까지 내리면 꺼짐 (형 2026-12-02: 단추 따로 없이) */
  const STEP = 1.6 * Math.PI / Math.max(1, (TVCH.length || 10) - 1); drag.acc += da; while (Math.abs(drag.acc) >= STEP) { const dir = drag.acc > 0 ? 1 : -1; drag.acc -= dir * STEP; drag.moved = true; tvDialSnd(); tvTune(tvS.ch + dir); } } /* 숫자판 한 칸 각도만큼 돌리면 한 채널 */
/* TV 목록 (형 2026-12-08 '위에서 고르면 그 목록만'): 위 창에서 고른 칸(YouTube·내 영상·Apple Music)만 아래 줄·오른쪽 목록에 */
function tvItemsH(chH, vH) { const S = window.__tvSrc ? window.__tvSrc() : 'youtube'; if (S === 'apple') { const V = window.__tvVids ? window.__tvVids() : []; return V.length ? V.map(vH).join('') : '<p class="tv-ld">Loading…</p>'; }
  return TVCH.map((c, i) => ((S === 'mine' ? c.file : !c.file && !c.amv) ? chH(c, i) : '')).join(''); }
function tvListFill() { const tl = $('tvlist'); if (!tl) return; let n = 0; tl.innerHTML = tvItemsH((c, i) => '<button data-c="' + i + '"><i>' + String(i + 1).padStart(2, '0') + '</i><span>' + c.name + ' · ' + c.genre + '<small></small></span></button>', (v) => '<button ' + v.a + '><i>' + String(++n).padStart(2, '0') + '</i><span>' + String(v.x.title).replace(/[<&]/g, '') + ' · ' + String(v.x.artist).replace(/[<&]/g, '') + '<small></small></span></button>'); tvHud(); }
function tvInfo(on) { // TV로 바꾸면 왼쪽 정보·오른쪽 목록을 채널로, 돌아오면 음반으로
  if (on) { if (!tvSaved) tvSaved = { al: $('h-al').textContent, tt: $('h-tt').textContent, meta: $('i-meta').innerHTML };
    let tl = $('tvlist'); if (!tl && TVCH.length) { tl = document.createElement('div'); tl.id = 'tvlist'; tl.className = 'list'; $('list').after(tl); tl.style.top = $('list').style.top; tl.style.bottom = $('list').style.bottom;
      setTimeout(tvListFill, 0);
      tl.addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (!b) return; if ((b.dataset.tl != null || b.dataset.tt != null || b.dataset.tq != null) && window.__tvPlayV) { window.__tvPlayV(b); return; } const i = +b.dataset.c; if (TVCH[i] && TVCH[i].amv && window.__tvSheet) { window.__tvSheet('apple'); return; } /* Apple Music = 한 채널이 아니라 영상 목록 창으로 (형 2026-12-08 '맨 아래 하나 뜨는데?') */ if (TVCH[i] && TVCH[i].file && tvO && (!tvO.files.length || (tvS.on && tvS.ch === i))) { if (!(tvS.on && tvS.ch === i)) tvTune(i); tvO.pick(); return; } /* 내 영상: 누르면 파일 고르기 (다시 누르면 다른 영상 고르기) */ if (tvS.on && tvS.ch === i) { tvPower(false); return; } tvTune(i); }); } /* 채널 누르면 그 채널, 나오는 채널 다시 누르면 끄기 */
    $('h-al').textContent = 'TV'; $('i-meta').innerHTML = ((TVCH.length || 12) - 2) + ' channels · YouTube<br>Official YouTube videos of each channel<br>My Videos: video files on this device<br>Apple Music: music videos in your library'; tvHud(); }
  else if (tvSaved) { $('h-al').textContent = tvSaved.al; $('h-tt').textContent = tvSaved.tt; $('i-meta').innerHTML = tvSaved.meta; tvSaved = null; }
}
function tvHud() { if (deck !== 'tv') return; const c = TVCH[tvS.ch], pl = !!(tvO && tvO.playing), pr = tvO && tvS.on ? tvO.prog() : null;
  $('h-tt').textContent = tvAm() && tvS.on && tvO && tvO.amT ? tvO.amT : c ? c.name : 'TV'; $('h-al').textContent = tvAm() && tvS.on && tvO && tvO.amT ? 'Apple Music' + (tvO.amA ? ' · ' + tvO.amA : '') : 'TV'; /* 데스크탑 윗줄: 가수 */ /* Apple Music 영상: 제목 줄 = 지금 영상 (형 2026-12-08 '영상 정보는 아래에') */
  $('i-st').textContent = tvS.on ? 'CH ' + String(tvS.ch + 1).padStart(2, '0') + (c ? ' · ' + c.genre : '') : 'TV OFF';
  $('i-nt').textContent = !tvS.on ? 'Press the red button or pick a channel' : tvAm() && tvO && tvO.amNeed === 'login' ? 'Sign in to Apple Music to watch' : tvAm() && tvO && tvO.amNeed === 'empty' ? 'No music videos in your Apple Music library' : tvMine() && tvO && tvO.dead ? 'This video format can’t play here. Try MP4.' : tvMine() && tvO && !tvO.files.length ? 'Tap the screen to choose videos' : tvO && tvO.needTap ? 'Tap the screen once' : pl && tvO.title ? '\u266A ' + tvO.title : tvDead() ? 'This channel is not available now' : pl && tvO.title ? '♪ ' + tvO.title : 'Connecting';
  $('i-bar').style.width = pr && pr[1] ? (Math.min(1, pr[0] / pr[1]) * 100).toFixed(1) + '%' : '0%';
  $('h-tm').innerHTML = tvS.on ? '<span>CH ' + String(tvS.ch + 1).padStart(2, '0') + ' / ' + String(TVCH.length || 10).padStart(2, '0') + '</span><span>' + (pr && pr[1] ? fmt(pr[0]) + ' / ' + fmt(pr[1]) : '') + '</span>' : '';
  document.querySelectorAll('#tvlist button').forEach((b) => b.classList.toggle('cur', tvS.on && +b.dataset.c === tvS.ch)); stripCur(tvS.on ? tvS.ch : -1); }
let tuneTo = null, ctlUndo = null; /* 목록에서 고르면 바늘이 그 자리로 미끄러져 감 */
setInterval(() => { if (tuneTo == null || !tuner) return; const d = tuneTo - tuner.f; if (Math.abs(d) < 0.02) { tuner.tune(tuneTo); tuneTo = null; } else tuner.tune(tuner.f + Math.sign(d) * Math.min(Math.abs(d), Math.max(0.03, Math.abs(d) * 0.12))); }, 30);
let radioSaved = null;
/* 오른쪽 목록·왼쪽 정보 = 지금 맨 앞 칸 (Apple Music / Roon / 우리 FM) (형 2026-12-08) */
function rlistFill() { const rl = $('rlist'); if (!rl || !RAD()) return; const h = window.__rdScrH ? window.__rdScrH('list') : null, k = !h ? 'fm' : h.indexOf('data-ra') > 0 ? 'apple' : 'roon';
  if (rl.dataset.k !== k || k !== 'fm') { rl.dataset.k = k; rl.innerHTML = h || '<button data-rdisc="1"><i>AP</i><span>Analog Play Discovery · Apple Music<small></small></span></button>' + STATIONS.map((s, i) => '<button data-r="' + i + '"><i>' + s.f.toFixed(1) + '</i><span>' + s.name + ' · ' + s.city + '<small></small></span></button>').join(''); rl.classList.toggle('rl-src', k !== 'fm'); }
  $('h-al').textContent = k === 'apple' ? 'APPLE MUSIC RADIO' : k === 'roon' ? 'ROON RADIO' : 'FM RADIO'; $('i-meta').innerHTML = k === 'fm' ? STATIONS.length + ' stations · FM 87.5–108 MHz<br>Live web streams from each broadcaster' : rl.children.length + ' stations · Live radio'; radioHud(); }
window.__rlistFill = rlistFill;
function radioInfo(on) { // 라디오로 바꾸면 왼쪽 정보·오른쪽 목록을 방송으로, 돌아오면 음반으로
  if (on) { radioSaved = { al: $('h-al').textContent, tt: $('h-tt').textContent, meta: $('i-meta').innerHTML };
    let rl = $('rlist'); if (!rl) { rl = document.createElement('div'); rl.id = 'rlist'; rl.className = 'list'; $('list').after(rl); rl.style.top = $('list').style.top; rl.style.bottom = $('list').style.bottom;
      rl.addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (!b) return; if (b.dataset.ra != null || b.dataset.rk != null) { window.__rdScrClick && window.__rdScrClick(b); return; } if (b.dataset.rdisc) { window.__discTap && window.__discTap(b); return; } /* 형 12/11 '우리꺼는 어디에?': 오른쪽 목록 맨 위에도 */ const s = STATIONS[+b.dataset.r]; tuneTo = null; if (tuner.on && tuner.station() === s) { if (tuner.hold) tuner.pause(false); else tuner.power(false); radioHud(); return; } /* 멈춘 방송을 다시 누르면 이어서 */ tuner.tune(s.f); if (!tuner.on) tuner.power(true); radioHud(); }); } /* 방송국 누르면 바로 그 방송, 나오는 방송 다시 누르면 끄기 (형 2026-11-30) */
    rl.dataset.k = ''; try { window.__srcAuto && window.__srcAuto(); } catch (e) {} rlistFill(); }
  else if (radioSaved) { $('h-al').textContent = radioSaved.al; $('h-tt').textContent = radioSaved.tt; $('i-meta').innerHTML = radioSaved.meta; }
}
let rLock = '';
function radioBlink(el) { if (!el) return; el.classList.remove('rblink'); void el.offsetWidth; el.classList.add('rblink'); }
function radioHud() { if (!tuner) return; const s = tuner.station(), f = tuner.f.toFixed(1);
  if (window.__amSt && (tuner.on || !(window.apAM && window.apAM.stationOn))) { window.__amSt = null; if (tuner.on) try { window.apAM.stopStation(); } catch (e) {} } /* 우리 FM을 켜면 Apple Music 방송은 멈춤 */
  if (tuner.on && window.__rdRoonStop) window.__rdRoonStop(); /* …Roon 방송도 */
  { const locked = tuner.on && s && tuneTo == null && tuner.sig > 0.9 ? s.name : ''; /* 방송이 딱 잡히면 이름이 두 번 깜빡, 찾는 동안은 흐리게 (형 2026-11-30) */
    $('h-tt').classList.toggle('rseek', tuner.on && !locked);
    if (locked && locked !== rLock) { const i = STATIONS.indexOf(s); radioBlink($('h-tt')); radioBlink($('rlist') && $('rlist').querySelector('[data-r="' + i + '"]')); radioBlink($('tstrip') && $('tstrip').querySelector('[data-r="' + i + '"]')); }
    if (radio) radio.lightStation(locked ? STATIONS.indexOf(s) : -1); /* 눈금판 그 이름 뒤에도 불 */
    rLock = locked; }
  const rk = ($('rlist') && $('rlist').dataset.k) || 'fm'; $('h-tt').textContent = !tuner.on && window.__amSt ? window.__amSt.title : !tuner.on && window.__rdRoon ? window.__rdRoon : !tuner.on && rk !== 'fm' ? (rk === 'apple' ? 'Apple Music' : 'Roon') /* 꺼져 있고 화면이 Apple·Roon 목록이면 눈금 자리 방송 이름 대신 (형 2026-12-08) */ : s ? s.name : 'FM ' + f; /* Apple Music·Roon 방송 중이면 그 이름 */
  if (RAD()) $('h-al').textContent = tuner.on ? 'FM RADIO' : window.__amSt ? (window.__amSt.id === 'disc' ? 'AP RADIO' : 'APPLE MUSIC RADIO') : window.__rdRoon ? 'ROON RADIO' : rk === 'apple' ? 'APPLE MUSIC RADIO' : rk === 'roon' ? 'ROON RADIO' : 'FM RADIO'; /* 형 12/11 '우리 것 트는데 아래에 APPLE MUSIC RADIO': 목록 칸 말고 지금 나오는 것 기준 */
  const dI = !tuner.on && window.__amSt && window.__amSt.id === 'disc' && window.__discInfo ? window.__discInfo() : null; /* 형 12/11: AP Radio면 곡목 */
  if (dI) { $('h-tt').textContent = dI.work; if (RAD()) $('h-al').textContent = 'AP RADIO · ' + dI.comp; } /* 형 12/11 '위치 반대': 작은 줄 작곡가, 큰 제목 작품 */ /* 형 12/11 배치: 위 AP RADIO, 제목 작곡가, 아래 작품·악장·연주자·다음 */ /* 형 12/11 '플레이하면 화면에 음반 정보·앨범까지': 곡명 크게, 작곡가·작품 작게, 표지는 pp-cv */
  document.documentElement.classList.toggle('disc-on', !!dI); if (dI) { const dc = $('i-dcv'); if (dc && dI.img && dc.dataset.s !== dI.img) { dc.dataset.s = dI.img; dc.src = dI.img; } }
  if (!dI && window.__dIWas) { window.__dIWas = false; rlistFill(); return; } window.__dIWas = !!dI; /* 형 12/11 '꺼도 악장·연주자 남음': 끄면 방송 안내로 되돌림 */
  if (dI) { const e = (t) => String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]); $('i-meta').innerHTML = [dI.mv, dI.perf].filter(Boolean).map(e).join('<br>'); }
  $('i-st').textContent = dI ? 'AP Radio · Apple Music' : !tuner.on && window.__amSt ? 'Apple Music · Live radio' : !tuner.on && window.__rdRoon ? 'Roon · Live radio' : tuner.on ? (tuner.hold ? '■ Paused · FM ' : 'ON AIR · FM ') + f + ' MHz' : 'RADIO OFF';
  $('i-nt').textContent = dI ? (dI.mv || dI.work) : !tuner.on && window.__amSt ? 'Apple Music' : !tuner.on && window.__rdRoon ? 'Plays on your Roon zone.' : !tuner.on ? (deck === 'dab' ? 'Press ⏻ or pick a station' : 'Slide VOLUME or pick a station') : s ? (tuner.title && tuner.sig >= 0.5 ? '\u266A ' + tuner.title : s.city + ' · ' + s.genre + (tuner.sig < 0.5 ? ' · Connecting' : '')) : 'Static · searching'; /* 곡 정보가 있으면 그것 (형 2026-11-30) */
  $('i-bar').style.width = (tuner.on ? Math.round(tuner.sig * 100) : 0) + '%';
  $('h-tm').innerHTML = '<span></span><span></span>'; /* 볼륨은 기기 버튼으로 (형 2026-11-30) */ /* 아이폰 + 국내 방송(HLS): 웹에서 볼륨을 못 바꿈 — 문제 순간 한 줄 */
  stripCur(s ? STATIONS.indexOf(s) : -1);
  const tt = tuner.on && s && tuner.sig >= 0.5 ? (tuner.title || '') : ''; /* 곡 정보: 기계엔 안 띄우고 목록의 그 방송 아래에 (형 2026-11-30) */
  document.querySelectorAll('#rlist button').forEach((b) => { const me = !!s && STATIONS[+b.dataset.r] === s; b.classList.toggle('cur', me); const sm = b.querySelector('small');
    if (sm) { const v = me ? tt : ''; if (sm.dataset.t !== v) { sm.dataset.t = v; sm.innerHTML = v ? '<span>\u266A ' + v.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])) + '</span>' : ''; requestAnimationFrame(() => { const sp = sm.firstChild; sm.classList.toggle('run', !!sp && sp.scrollWidth > sm.clientWidth); }); } } }); if (window.__rdCur) document.querySelectorAll('#rlist [data-ra],#rlist [data-rk],#tstrip [data-ra],#tstrip [data-rk]').forEach((b) => b.classList.toggle('cur', window.__rdCur(b))); }

// ---------- pointer: grab the arm, tap the record, or look around ----------
const armAngle = (p) => { const a = Math.atan2(p[1] - PIVOT_Y, p[0] - PIVOT_X); return a < 0 ? a + TAU : a; };
const touches = new Map();
// 휴대폰 확대 (형 2026-11-29): 어느 보기든 두 손가락으로 벌리면 확대, 확대한 상태에서 한 손가락으로 끌면 이동, 아래 보기 버튼(FRONT·TOP 등)을 누르면 원래대로 (두 번 톡은 판 위에서 재생과 헷갈려서 안 씀)
let pinchK = 1, lastTap = 0, vMoved = false;   /* vMoved: 고정 각도에서 손으로 옮겼으면 기본 자리로 끌어당기지 않음 (형 2026-12-07: TOP이 옆으로 치우치면 크기 그대로 옮기기) */
const zoomedTouch = (e) => e.pointerType === 'touch' && pinchK < 0.95;
canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch' && e.isPrimary && (e.clientY > innerHeight - 44 || e.clientY < 28)) { drag = null; touches.clear(); return; } /* 형 12/11 '아래에서 쓸어올릴 때 LP 각도도 같이 움직임': 화면 맨 아래(홈 손짓)·맨 위(알림 손짓)에서 시작한 손짓은 화면 돌리기로 안 씀 */
  if (e.isPrimary) camPre = { az: S.az, el: S.el, pan: [...S.pan], t: Date.now() }; /* 형 2026-12-09: 홈으로 나가는 손짓이 화면 돌리기로 읽혀 수평이 되던 것 → 나가기 직전 끌기는 되돌림 */
  try { canvas.setPointerCapture(e.pointerId); } catch (x) {}
  if (e.isPrimary) touches.clear(); /* 새 손짓의 첫 손가락: 지난 손짓에서 떨어진 걸 못 들은 손가락 기록 지움 (형 2026-11-30: 아이폰 FREE에서 확대만 되고 안 돌아감) */
  touches.set(e.pointerId, [e.clientX, e.clientY]);
  if (touches.size === 1 && (deck === 'radio' || deck === 'dab') && tuner) ctlUndo = { t: Date.now(), on: tuner.on, vol: tuner.vol, f: tuner.f, hold: tuner.hold };
  if (touches.size === 2 && ctlUndo && Date.now() - ctlUndo.t < 600) { const u = ctlUndo; ctlUndo = null; tuneTo = null; if (tuner.on !== u.on) tuner.power(u.on); tuner.setVol(u.vol); if (Math.abs(tuner.f - u.f) > 0.001) tuner.tune(u.f); if (tuner.pause && tuner.hold !== u.hold) tuner.pause(u.hold); radioHud(); } /* 두 손가락 확대인데 첫 손가락이 다이얼·볼륨·버튼에 먼저 닿아 라디오가 제멋대로 움직이던 것 → 첫 손가락 조작 되돌림 (형 2026-12-02) */
  if (touches.size === 2 && (!view || e.pointerType === 'touch')) { const [a, b] = [...touches.values()]; drag = { type: 'pinch', d0: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, z0: view ? pinchK : freeK, mx: (a[0] + b[0]) / 2, my: (a[1] + b[1]) / 2 }; return; }
  if (deck !== 'lp') { if (!cdDown(e)) drag = { type: (!view && (e.button === 2 || e.shiftKey)) || zoomedTouch(e) ? 'pan' : 'orbit', x: e.clientX, y: e.clientY }; else if (drag && drag.type === 'cdtap') drag.zt = zoomedTouch(e); if (!drag || drag.type !== 'cdtap') canvas.style.cursor = 'grabbing'; return; }
  if (onStart(e.clientX, e.clientY)) { drag = null; lpPress = { i: 1, until: Date.now() + 180 }; snd('lpkey'); toggleMotor(); return; }
  if (onCue(e.clientX, e.clientY)) { drag = null; lpPress = { i: 0, until: Date.now() + 180 }; snd('cue'); cueButton(); return; }
  if (onStopBtn(e.clientX, e.clientY)) { drag = null; lpPress = { i: 2, until: Date.now() + 180 }; snd('lpkey'); stopButton(); return; }
  if (volInfo() && onFader(e.clientX, e.clientY)) { const p = renderer.pick(e.clientX, e.clientY, fadZ()); drag = { type: 'fader', sy: e.clientY, v0: dialV(), kc: model === 'compact' ? cdToScreen([CPF.kx, CPF.y - 0.012, CPF.z]) : null, ka: null, off: p ? (model === 'dj' || model === 'compact' ? 0 : FAD.y0 + fdx() + (S.faderY || 0) - p[0]) : 0 }; canvas.style.cursor = 'grabbing'; return; }
  const pa = renderer.pick(e.clientX, e.clientY, 0.018), p = renderer.pick(e.clientX, e.clientY, 0);
  if (pa && renderer.armDistance(pa, S.al) < (e.pointerType === 'touch' ? 0.03 : 0.02) && !(lidOnNow() && !lidOpen && lidAt(e.clientX, e.clientY)) /* 형 2026-12-09 저녁 '뚜껑이랑 바늘이 같이 움직임': 닫힌 덮개 위를 누르면 톤암은 안 잡고 덮개만 (끌면 화면 돌리기) */) { const lidShut = lidOnNow() && !lidOpen; if (lidOnNow()) lidSet(true); /* 덮개가 닫혀 있으면 저절로 먼저 열림 */ drag = { type: 'arm', off: S.al - armAngle(pa), x0: e.clientX, y0: e.clientY, pend: e.pointerType === 'touch' || lidShut }; /* 형 2026-12-09 '뚜껑만 눌렀는데 재생됨': 닫힌 덮개 너머 톤암은 그냥 누르면 덮개만 열리고, 끌어야 톤암이 움직임 */ if (!drag.pend) liftNeedle(); } /* 형 2026-12-09 '확대하려는데 곡이 멈춤': 손가락은 실제로 끌 때만 바늘을 듦 — 두 손가락 확대의 첫 손가락이 바늘에 닿아도 안 멈춤 */
  else if (p && Math.hypot(p[0], p[1]) < R_DISC && !(lidOnNow() && !lidOpen && lidAt(e.clientX, e.clientY))) { /* 형 2026-12-09 '뚜껑만 눌렀는데 재생됨': 덮개가 닫혀 있으면 판 위를 눌러도 아래 덮개 줄로 가서 덮개만 열림 */ if (lpLidOn) lidSet(true); drag = { type: 'tap', p, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, zt: zoomedTouch(e) }; }
  else if (lidAt(e.clientX, e.clientY)) drag = { type: 'cdtap', act: () => lidSet(!lidOpen), x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, zt: zoomedTouch(e) };   /* 덮개 누르면 열고 닫음, 끌면 돌리기 */
  else drag = { type: (!view && (e.button === 2 || e.shiftKey)) || zoomedTouch(e) ? 'pan' : 'orbit', x: e.clientX, y: e.clientY };
  canvas.style.cursor = 'grabbing';
});
canvas.addEventListener('pointermove', (e) => {
  if (touches.has(e.pointerId)) touches.set(e.pointerId, [e.clientX, e.clientY]);
  if (!drag && deck !== 'lp') { canvas.style.cursor = cdHover(e.clientX, e.clientY); return; }
  if (drag && drag.type === 'ant') { antMove(e); return; }
  if (drag && (drag.type === 'tch' || drag.type === 'tvol')) { tvMove(e); return; } if (drag && drag.type === 'tbtn') return;
  if (drag && drag.type === 'dknob') { drag.v0 = Math.max(0, Math.min(1, drag.v0 + turnDelta(e) / (5 / 3 * Math.PI))); dabVol(drag.v0); return; } if (drag && drag.type === 'dbtn') return;
  if (drag && (drag.type === 'rvol' || drag.type === 'rbtn' || drag.type === 'rwheel')) { radioMove(e); return; }
  if (drag && drag.type === 'slide') { const r = tapeSlide(e.clientX, e.clientY); if (r) setVol01(r.t); return; }
  if (drag && drag.type === 'knob') { const da = turnDelta(e); if (!da) return; drag.v = Math.max(0, Math.min(1, drag.v + da / (5 / 3 * Math.PI))); /* 시계 방향으로 돌리면 크게 (노브 눈금 270°) */ setVol01(drag.v); return; }
  if (drag && drag.type === 'cdtap') { if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 6) drag.type = drag.zt ? 'pan' : 'orbit'; else return; }
  if (!drag) { canvas.style.cursor = onStart(e.clientX, e.clientY) || onCue(e.clientX, e.clientY) || onStopBtn(e.clientX, e.clientY) ? 'pointer' : volInfo() && onFader(e.clientX, e.clientY) ? 'ns-resize' : 'grab'; return; }
  if (drag.type === 'pinch') { const [a, b] = [...touches.values()]; if (b) { const k = drag.z0 * drag.d0 / (Math.hypot(a[0] - b[0], a[1] - b[1]) || 1); if (view) { pinchK = Math.max(0.3, Math.min(3, k)); /* 형 2026-12-07: CD 3 FRONT가 너무 커서 줄여야 하는데 1.15배까지만 줄던 것 → 3배까지 */ const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, p0 = renderer.pick(drag.mx, drag.my, 0), p1 = renderer.pick(mx, my, 0); if (p0 && p1 && Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) > 1e-5) { vMoved = true; S.pan[0] = Math.max(-0.35, Math.min(0.35, S.pan[0] - (p1[0] - p0[0]))); S.pan[1] = Math.max(-0.35, Math.min(0.35, S.pan[1] - (p1[1] - p0[1]))); } drag.mx = mx; drag.my = my; }   /* 고정 각도도 확대하면 두 손가락으로 옮길 수 있게 (형 2026-12-07: 맞춰서 저장) — 원래 크기로 돌아오면 기본 자리로 */ else { const lowCam = deck === 'dab' || deck === 'radio' || deck === 'tv'; freeK = Math.max(lowCam ? (PHONE ? 0.13 : Math.min(0.3, drag.z0 * 0.85)) : 0.2, Math.min(1.8, k)); /* 형 2026-12-05: 라디오가 더 안 커짐 → 0.3에서 0.13까지 */ /* 아이폰은 카메라가 멀어서 더 당겨도 앞판에 안 닿음 */ /* 라디오·TV 시작 크기가 0.6보다 가까우면 손대자마자 0.6으로 튀던 것 (형 2026-12-02) */ const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      if (lowCam) { const q0 = cdToScreen([0, 0, 0.05]), q1 = cdToScreen([0.1, 0, 0.05]), ppm = q0 && q1 ? Math.hypot(q1[0] - q0[0], q1[1] - q0[1]) / 0.1 : 0; if (ppm > 1) S.pan[0] = Math.max(-0.35, Math.min(0.35, S.pan[0] - (mx - drag.mx) / ppm)); drag.mx = mx; drag.my = my; return; } /* 라디오·TV는 거의 정면(낮은 각도)이라 바닥에 찍어 옮기면 값이 널뛰어 크기·위치가 뚝뚝 튐 → 좌우 이동만, 화면 거리로 (형 2026-12-02) */
      const p0 = renderer.pick(drag.mx, drag.my, 0), p1 = renderer.pick(mx, my, 0); /* 두 손가락으로 끌면 화면 이동 (형 2026-11-30) */
      if (p0 && p1) { S.pan[0] = Math.max(-0.35, Math.min(0.35, S.pan[0] - (p1[0] - p0[0]))); S.pan[1] = Math.max(-0.35, Math.min(0.35, S.pan[1] - (p1[1] - p0[1]))); } drag.mx = mx; drag.my = my; } } return; }
  if (drag.type === 'fader') { if (model === 'compact' && drag.kc) { const dx = e.clientX - drag.kc[0], dy = e.clientY - drag.kc[1]; if (Math.hypot(dx, dy) < 6) return; const a = Math.atan2(dx, -dy); if (drag.ka != null) { let d = a - drag.ka; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; drag.v0 = Math.max(0, Math.min(1, drag.v0 + d / (1.5 * Math.PI))); setVolFromY(FAD.lo + 0.008 + drag.v0 * (FAD.hi - FAD.lo - 0.016)); } drag.ka = a; return; } /* 형 12/11 'LP4 볼륨 11시~4시만, 반대로': 위아래가 아니라 손가락을 손잡이 둘레로 돌리는 만큼 (시계 방향 = 크게) */
    if (model === 'dj' || model === 'compact') { const v = Math.max(0, Math.min(1, drag.v0 + (drag.sy - e.clientY) / 160)); setVolFromY(FAD.lo + 0.008 + v * (FAD.hi - FAD.lo - 0.016)); return; } /* 다이얼: 위로 끌면 커짐 (160px = 끝까지) */ const p = renderer.pick(e.clientX, e.clientY, fadZ()); if (p) setVolFromY(p[0] - fdx() + drag.off); return; }
  if (drag.type === 'arm') { if (drag.pend) { if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 6) return; drag.pend = false; liftNeedle(); } const pa = renderer.pick(e.clientX, e.clientY, 0.018); if (pa) { S.al = Math.max(alphaForRadius(0.05), Math.min(restA(), armAngle(pa) + drag.off)); S.zt = 5e-3; } return; }
  if (drag.type === 'tap' && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 6) drag.type = drag.zt ? 'pan' : 'orbit';
  if (drag.type === 'pan') { const p0 = renderer.pick(drag.x, drag.y, 0), p1 = renderer.pick(e.clientX, e.clientY, 0);
    if (p0 && p1) { S.pan[0] = Math.max(-0.35, Math.min(0.35, S.pan[0] - (p1[0] - p0[0]))); S.pan[1] = Math.max(-0.35, Math.min(0.35, S.pan[1] - (p1[1] - p0[1]))); }
    drag.x = e.clientX; drag.y = e.clientY; return; }
  if (drag.type === 'orbit' && view && PHONE && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 14) return; /* 두 손가락 댈 때 첫 손가락이 살짝 움직인 걸로 FREE가 되지 않게 (형 2026-12-07: 가로에서 고정 각도 저장이 FREE로 들어감) */
  if (drag.type === 'orbit' && view && PHONE) { const f = document.querySelector('#vw button[data-v=free]'), p0 = [...S.pan], k0 = window.__focusOf ? ((window.__viewSaved && window.__viewSaved()) || window.__focusOf())[2] * pinchK * (/45$/.test(view) ? 1.15 : 1) : freeK; if (f) f.click(); if (window.__homeOf && window.__homeOf()) { S.pan = p0; freeK = k0; camT = null; } /* LP만: 보던 자리·크기 그대로 이어서 돌림 */ } /* 아이폰: 각도 고정 중에 돌리면 바로 FREE로 (형 2026-12-02: 돌아가야 함) */
  if (drag.type === 'orbit' && view) { return; } // 형 2026-11-28: 턴테이블은 고정 (확대·이동 뺌)
  if (false) { // 보기 고정: 끌면 화면이 옮겨짐(지도처럼), 각도는 그대로 (형 2026-11-28)
    const p0 = renderer.pick(drag.x, drag.y, 0), p1 = renderer.pick(e.clientX, e.clientY, 0);
    if (p0 && p1) { S.pan[0] = Math.max(-0.35, Math.min(0.35, S.pan[0] - (p1[0] - p0[0]))); S.pan[1] = Math.max(-0.35, Math.min(0.35, S.pan[1] - (p1[1] - p0[1]))); }
    drag.x = e.clientX; drag.y = e.clientY; return; }
  if (drag.type === 'orbit') { camT = null; /* 처음 장면이 끌려가는 손을 덮어쓰지 않게 */ S.az -= (e.clientX - drag.x) * 0.006; S.el = Math.max(0.02, Math.min(1.55, S.el + (e.clientY - drag.y) * 0.006)); drag.x = e.clientX; drag.y = e.clientY; }
});
let camPre = null, camRel = 0; addEventListener('visibilitychange', () => { if (!document.hidden || !camPre || !(drag || Date.now() - camRel < 1500) || Date.now() - camPre.t > 3000) return; if (window.__camLog) window.__camLog('undo swipe'); S.az = camPre.az; S.el = camPre.el; S.pan = camPre.pan; camT = null; drag = null; touches.clear(); camPre = null; }); /* 손 뗀 뒤 1.5초 안에(또는 끌던 중에) 앱이 숨겨지면, 3초 안에 시작한 끌기만 되돌림 */
const release = () => {
  camRel = Date.now();
  if (!drag) return;
  if (deck === 'radio' && radio && /^(rvol|rbtn|rwheel)$/.test(drag.type)) radioUp();
  if (drag.type === 'ant') antSave();
  if (drag.type === 'tch' && !drag.moved) { tvDialSnd(); tvTune(tvS.ch + 1); } /* 채널 다이얼을 누르기만 하면 다음 채널 */
  if (drag.type === 'cdtap') { if (drag.act) drag.act(); else if (album && album.tracks.length) cdPlayPause(); }
  else if (drag.type === 'arm' && !drag.pend) { const [x, y] = stylusXY(S.al); playAt(Math.hypot(x, y)); }
  else if (drag.type === 'tap') { const r = Math.hypot(drag.p[0], drag.p[1]); if (r > R_LABEL + 0.002) { if (TAP_PLAY) { S.al = alphaForRadius(r); playAt(r); } } else if (sideOn() && !flip && album) { const k = sideK(album.tracks), ns = lpSide ? 0 : 1; startFlip(ns, ns ? k : 0, true); } } /* 형 2026-12-09: 라벨을 누르면 판 뒤집기 (A·B면일 때) */
  drag = null; canvas.style.cursor = 'grab';
};
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(t, (e) => { touches.delete(e.pointerId); release(); });
let rWheelAcc = 0;
canvas.addEventListener('wheel', (e) => { e.preventDefault();
  if (deck === 'tv' && tvR) { const h = tvAt(e.clientX, e.clientY); if (h === 'vol') { tvSetVol(tvS.vol - e.deltaY * 0.0015); return; } if (h === 'ch') { { const w = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; if (w * tvWheelAcc < 0) tvWheelAcc = 0; tvWheelAcc += w; } /* 더 크게 움직인 쪽만, 방향 바뀌면 새로 (형 2026-11-30: 거꾸로 막힘) */ if (Math.abs(tvWheelAcc) >= 40) { const d = tvWheelAcc > 0 ? 1 : -1; tvWheelAcc = 0; tvDialSnd(); tvTune(tvS.ch + d); } return; } } /* TV: 다이얼 위 스크롤 */
  if (deck === 'dab' && dab && tuner && dabAt(e.clientX, e.clientY) === 'knob') { dabVol(tuner.vol - e.deltaY * 0.0015); return; } /* 디지털: 노브 위 스크롤 = 볼륨 */
  if (deck === 'radio' && radio && tuner) { const px = radioLow(e.clientX, e.clientY); if (px != null && Math.abs(px) < RADIO.WSX + 0.012) { /* 데스크탑: 튜닝 휠 위에서 마우스 휠을 굴리면 방송 한 칸씩 (형 2026-11-30) */
    { const w = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; if (w * rWheelAcc < 0) rWheelAcc = 0; rWheelAcc += w; } if (Math.abs(rWheelAcc) >= 40) { const dir = rWheelAcc > 0 ? 1 : -1; rWheelAcc = 0; snd('detent'); const a = tuner.next(dir, tuneTo != null ? tuneTo : tuner.f); if (a != null) { tuneTo = a; if (!tuner.on) { if (tuner.vol < 0.05) tuner.setVol(0.5); tuner.power(true); } } radioHud(); } return; } }
  if (view) return; freeK = Math.max(deck === 'dab' || deck === 'radio' || deck === 'tv' ? 0.3 : 0.25, Math.min(1.8, freeK * Math.exp(e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)))); /* 라디오·TV는 작아서 끝까지 당기면 카메라가 앞판에 붙음 (형 2026-11-30) */ }, { passive: false });
canvas.addEventListener('dblclick', () => { if (!view) { freeK = 1; S.pan = [0, 0]; } }); // FREE: 두 번 누르면 원래대로
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
 // 두 번 누르면 원래 크기·자리
addEventListener('keydown', (e) => {
  if (e.code === 'Space') { e.preventDefault(); return; } // 이 방은 바늘로만 제어 (형 2026-11-28)
  else if (e.key === 'Escape') close();
});
// 이 방은 아날로그처럼 (형 2026-11-28): 닫으면 무조건 멈춤 · 다른 음반을 올리면 나오던 소리 멈추고 바늘은 거치대에서 대기
function stopAll(keep, auto) { if (now && now.ok && now.state === 'playing') { const zone = now.selected || now.zone || ''; const body = JSON.stringify(auto ? { action: 'pause', zone, auto: true } : { action: 'pause', zone }); /* auto = 형이 누른 게 아님 → 다른 앱이 튼 소리는 서버가 안 멈춤 */
  if (keep && navigator.sendBeacon) navigator.sendBeacon(RL + '/control', new Blob([body], { type: 'application/json' })); else fetch(RL + '/control', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {}); now.state = 'paused'; } }
function close() {
  if (ATLAS && AP()) { const pl = !PHONE && !!(now && now.ok && now.state === 'playing'); /* 아이폰은 닫아도 음악 그대로 */ try { AP().postMessage({ alListenClose: true, pause: pl, zone: (now && (now.selected || now.zone)) || '' }, O); } catch (e) {} return; } // Atlas: 멈춤은 부모 창이 보냄
  stopAll(true); if (parent !== window) parent.postMessage({ alListenClose: true }, O); else if (DEMO || /\/play\//.test(document.referrer) || history.length <= 1) location.replace('../play/home/index.html?back=1'); /* 형 2026-12-07: 첫 화면에서 들어올 때 뒤로 가기 기록을 안 남기므로(왼쪽 끝 끌면 나가던 것) 처음으로는 첫 화면 주소로 */ else history.back(); /* 데모: 닫으면 첫 화면 (형 2026-12-03) */
}
addEventListener('pagehide', () => { if (!ATLAS) stopAll(!DEMO, !mine()); }); /* 데모는 fetch로 → 데모 소리만 멈춤(진짜 Roon 안 건드림) */ /* Analog Play 규칙 (형 2026-12-04): 감상실을 나가면 음악도 멈춤 — 방에 올린 음반이면 무조건, 아니면 우리가 건 재생만 */
$('close').addEventListener('click', close);
$('rot-x') && $('rot-x').addEventListener('click', () => { try { AP() && AP().postMessage({ alListenClose: true }, O); } catch (e) {} }); // 아이폰 세로 안내에서 닫기: 음악은 그대로
function setView(v) { vMoved = false; if (v === 'front' && NO_FRONT()) v = 'free'; if (deck === 'tv' && VIEWS['tv_' + v]) { view = 'tv_' + v; camT = VIEWS[view]; S.zoomT = 0; S.pan = [0, 0]; freeK = 1; pinchK = 1; try { localStorage.setItem('alListenView', v); } catch (e) {} document.querySelectorAll('#views button[data-v]').forEach((b) => b.classList.toggle('on', b.dataset.v === v)); return; } if (v === 'top' && NO_TOP()) v = 'free'; if (deck === 'tv' && v === 'free') camT = TV_FREE; try { localStorage.setItem('alListenView', v === 'free' ? 'free' : v); } catch (e) {} if (PHONE && v === 'free') { view = ''; const HM = window.__homeOf ? window.__homeOf() : null, FU = window.__fullOf ? window.__fullOf() : null; camT = HM ? { az: HM[4] || 0, el: HM[3] } : FU ? { az: -0.45, el: FU[1] } : null; freeK = HM ? HM[2] : FU ? FU[0] : 1; S.pan = HM ? [HM[0], HM[1]] : [0, 0]; /* 아이폰 FREE: 확정한 기기는 첫 각도로, 나머지는 예전대로 기기 전체를 비스듬히 */ document.querySelectorAll('#views button[data-v]').forEach((b) => b.classList.toggle('on', b.dataset.v === 'free')); return; } if (PHONE) { const k = v === 'front' ? 'phone' : 'ph_' + v; if (!VIEWS[k]) return; view = k; camT = VIEWS[k]; document.querySelectorAll('#views button[data-v]').forEach((b) => b.classList.toggle('on', b.dataset.v === v)); return; } // 아이폰 가로: 폰 화면에 맞춘 각도, 저장 안 함
  if (v === 'free') { view = ''; camT = deck === 'tv' ? TV_FREE : { az: VIEWS.front.az, el: VIEWS.front.el }; S.zoomT = 0; S.pan = [0, 0]; freeK = 1; pinchK = 1; /* 데스크탑 FREE = 처음 세팅한 화면으로 (형 2026-12-04) */ try { localStorage.setItem('alListenView', 'free'); } catch (e) {} document.querySelectorAll('#views button[data-v]').forEach((b) => b.classList.toggle('on', b.dataset.v === 'free')); return; }
  if (!VIEWS[v]) return; view = v; camT = VIEWS[v]; S.zoomT = 0; S.pan = [0, 0]; freeK = 1; pinchK = 1; try { localStorage.setItem('alListenView', v); } catch (e) {}
  document.querySelectorAll('#views button[data-v]').forEach((b) => b.classList.toggle('on', b.dataset.v === v)); }
if (PHONE) (() => { const d = document.createElement('i'); d.style.cssText = 'position:fixed;left:0;top:0;width:0;height:env(safe-area-inset-top,0px);visibility:hidden;pointer-events:none'; document.documentElement.appendChild(d); const fix = () => { const app = navigator.standalone || matchMedia('(display-mode: standalone)').matches, h = Math.max(screen.width, screen.height); if (app && innerHeight > innerWidth && d.getBoundingClientRect().height < 1 && Math.min(screen.width, screen.height) < 600) document.documentElement.style.setProperty('--sat', (h >= 874 ? 62 : h >= 852 ? 59 : h >= 812 ? 47 : 20) + 'px'); else document.documentElement.style.removeProperty('--sat'); }; fix(); addEventListener('resize', fix); addEventListener('orientationchange', () => [80, 300, 700].forEach((t) => setTimeout(fix, t))); })(); /* 홈 화면 앱 세로: 위 안전 여백이 0으로 읽혀 아이콘이 시계·배터리 밑에 숨던 것 → 기종별 높이로 (형 2026-12-05) */
if (PHONE) { const pt = () => { document.documentElement.classList.toggle('pt', innerHeight > innerWidth); if (scrollX || scrollY) scrollTo(0, 0); }; pt(); addEventListener('resize', pt); addEventListener('orientationchange', () => [60, 250, 600].forEach((t) => setTimeout(pt, t))); if (window.visualViewport) visualViewport.addEventListener('resize', pt); ['gesturestart', 'gesturechange'].forEach((e) => document.addEventListener(e, (ev) => ev.preventDefault(), { passive: false })); } /* 아이폰: 돌린 직후 크기가 늦게 바뀜 → 몇 번 더 확인, 페이지 확대·밀림 막기 (형 2026-12-02) */
/* 아이폰 사파리에서 가로로 돌리면: 주소창이 화면을 먹으니 홈 화면 추가 방법 안내 (형 2026-12-05: 많이들 모름). 홈 화면 앱으로 열면 안 나옴 */
if (PHONE && !(navigator.standalone || matchMedia('(display-mode: standalone)').matches || (window.__apNative || (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.apNow)))) { /* 형 2026-12-09: 설치한 앱 안에서도 가로로 돌리면 '홈 화면에 추가' 안내가 뜨던 것 → 앱이면 안 띄움 */ let off = false; try { off = !!sessionStorage.getItem('apA2hsOff'); } catch (e) {}
  if (!off) { const SH = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M8 10H6v10h12V10h-2"/></svg>', AD = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/></svg>';
    const w = document.createElement('div'); w.id = 'a2l'; w.className = 'a2l';
    w.innerHTML = '<div class="a2l-c"><img src="../play/icons/apple-touch-icon.png" alt=""><b>Add to Home Screen</b><p>Landscape opens full screen from the Home Screen icon.</p>'
      + '<ol><li><i>' + SH + '</i><span>Tap Share at the top right</span></li><li><i>' + AD + '</i><span>Scroll down, choose Add to Home Screen</span></li><li><i><img src="../play/icons/apple-touch-icon.png" alt=""></i><span>Open Analog Play from the Home Screen</span></li></ol>'
      + '<button type="button" class="a2l-x">Not now</button></div>';
    document.body.appendChild(w);
    w.querySelector('.a2l-x').addEventListener('click', () => { w.remove(); try { sessionStorage.setItem('apA2hsOff', '1'); } catch (e) {} }); } }
/* 모델 아이콘 (형 2026-12-03): 누른 기기 바로 아래에 그 기기의 두 모델 — 실제 생김새를 선으로, 30×20 */
const MIC = {
  lpm: ['<rect x="2" y="2.5" width="26" height="15" rx="2"/><circle cx="11.5" cy="10" r="5.6"/><circle cx="11.5" cy="10" r="1"/><path d="M23.5 5v8.5"/><path d="M3 20h24" stroke-width="0"/>',
        '<rect x="2" y="2.5" width="26" height="15" rx="1"/><rect x="4" y="4.2" width="14.6" height="11.6" rx="2"/><circle cx="11.3" cy="10" r="4.4"/><circle cx="11.3" cy="10" r=".9"/><path d="M23.5 5.5c0 4-1 6-4 7.6"/>',
        '<rect x="2" y="2.5" width="26" height="15" rx="1.5"/><circle cx="11.5" cy="10" r="6"/><circle cx="11.5" cy="10" r="4.4"/><circle cx="11.5" cy="10" r=".9"/><path d="M23 4.5c1.2 2 .6 4.2-1 6.3"/><path d="M25.5 9.5v6"/>', '<rect x="3.5" y="3" width="23" height="14" rx="2.5"/><circle cx="12.5" cy="9" r="5"/><circle cx="12.5" cy="9" r=".9"/><path d="M22.5 4.5v6.5"/><path d="M5 17h6M19 17h6" stroke-width="2.2"/>'] /* LP 4 작은 상자: 판 · 일자 바늘 · 앞 스피커 둘 */ /* LP 3 DJ: 판 테두리 두 줄 · S자 바늘 · 세로 볼륨 */,
  cdm: ['<path d="M5.5 3.5h19L28 12v4.5H2V12z"/><path d="M2 12h26"/><ellipse cx="13" cy="7.8" rx="5.6" ry="2.8"/><circle cx="25" cy="14.3" r="1"/>',
        '<rect x="2" y="4" width="26" height="12.5" rx="1.2"/><circle cx="6" cy="10.2" r="2.2"/><circle cx="24" cy="10.2" r="2.2"/><rect x="10" y="6.6" width="4.4" height="4.2"/><rect x="15.6" y="6.6" width="4.4" height="4.2"/><path d="M11 14h.01M13.7 14h.01M16.3 14h.01M19 14h.01"/>',
        '<rect x="4" y="2.5" width="22" height="15" rx="5"/><circle cx="15" cy="9" r="4.6"/><circle cx="15" cy="9" r="1"/><path d="M8 15.2h4M16 15.2h.01M18.5 15.2h.01M21 15.2h.01"/>'] /* CD 3 휴대용: 둥근 몸체 · 둥근 창 · 앞 단추 */,
  tpm: ['<rect x="2" y="4" width="26" height="13" rx="1.6"/><rect x="14.5" y="6.5" width="11" height="6" rx="1"/><circle cx="17.8" cy="9.5" r="1.2"/><circle cx="22.2" cy="9.5" r="1.2"/><path d="M5 7.5h.01M8 7.5h.01M11 7.5h.01M5 10.5h.01M8 10.5h.01M11 10.5h.01M5 13.5h.01M8 13.5h.01M11 13.5h.01M15 15h10"/>',
        '<rect x="2" y="4" width="26" height="13" rx="1.2"/><rect x="4.5" y="6.2" width="8" height="5" rx=".8"/><path d="M4.5 14h8M7.2 13v2M9.9 13v2"/><rect x="15" y="6.2" width="4.6" height="4"/><rect x="21" y="6.2" width="4.6" height="4"/><circle cx="23.2" cy="13.6" r="1.5"/>',
        '<rect x="5" y="3" width="20" height="14.5" rx="2.6"/><rect x="8" y="5.5" width="14" height="7.5" rx="1"/><circle cx="12" cy="9.2" r="1.6"/><circle cx="18" cy="9.2" r="1.6"/><path d="M9.5 15.3h2.5M13.8 15.3h2.5M18 15.3h2.5"/>'] /* TAPE 3 휴대용: 둥근 몸체 · 창 속 릴 둘 · 앞 건반 */,
  radm: ['<rect x="2" y="6" width="26" height="11" rx="1.6"/><path d="M16 6l6-4M4.5 13.2h21M8 11.8v2.8M12 11.8v2.8M16 11.8v2.8M20 11.8v2.8"/>',
         '<rect x="3" y="5" width="24" height="12.5" rx="2"/><path d="M18 5l6-3.5"/><circle cx="9" cy="11.2" r="3.8"/><rect x="16" y="7" width="8" height="3"/><circle cx="20" cy="14" r="1.8"/>'],
  tvm: ['<rect x="3" y="1.5" width="24" height="13" rx="2"/><rect x="5" y="3.5" width="14.5" height="9" rx="1.5"/><circle cx="23.2" cy="5.4" r="1.3"/><circle cx="23.2" cy="9.6" r="1.3"/><path d="M8 14.5l-2 4.5M22 14.5l2 4.5"/>',
        '<rect x="5" y="1" width="20" height="14" rx="1"/><rect x="7" y="2.8" width="16" height="7.4" rx=".8"/><circle cx="8.6" cy="12.6" r="1"/><circle cx="21.4" cy="12.6" r="1"/><path d="M8 15l-1.4 4M22 15l1.4 4"/>'] };
const micSvg = (id, i) => '<svg class="mic" viewBox="0 0 30 20" aria-hidden="true">' + ((MIC[id] || [])[i] || '') + '</svg>';
if (PHONE) { /* 세로 아래 절반 = 타일 조작판 (형 2026-12-02 참고: 스마트홈 벽판처럼 칸칸이 정돈) */
  const pp = document.createElement('div'); pp.id = 'pp'; pp.className = 'pp';
  pp.innerHTML = '<div class="t t-now"><div id="pp-cp"></div><div class="pp-run"><span id="pp-t"></span></div><small id="pp-al"></small><div class="t-tm" id="pp-tm">0:00</div><div class="pp-bar"><i id="pp-bar"></i></div></div>'
    /* 볼륨도 없음 (형 2026-12-02: 위 기기가 주인공 — 소리·재생은 기기에서, 아래는 보기 선택만) */
    /* 재생 단추는 없음 (형 2026-12-02: 아날로그 플레이 — 재생은 위 기기에서 직접) */
    + '<button class="t t-ic t-dev" data-a="dev" id="pp-dev"></button>' /* 형 2026-12-03: 곡목 한 줄, 네 칸 한 줄, 글자 대신 아이콘 */
    + '<button class="t t-ic t-view" data-a="view" id="pp-view"></button><button class="t t-ic t-look" data-a="col" id="pp-col1"><b>SCENE</b></button>'
    + '<button class="t t-ic t-col" data-a="tune" id="pp-tune"><b>TUNING</b></button>'   /* 형 2026-12-07: 아이폰은 3D·일러스트 칸 빼고 색상 / 튜닝 두 칸 (색 줄에 꾸미기까지 몰려 눌리지 않음) */ + '<div class="t t-opt" id="pp-opt"></div>';   /* 색: 지금 색 하나만 크게, 누르면 큰 색판 (형 2026-12-02: 손가락으로 누르기 힘듦) */
  document.body.appendChild(pp);
  { const cv = document.createElement('img'); cv.id = 'pp-cv'; cv.alt = ''; cv.style.display = 'none'; document.body.appendChild(cv); cv.addEventListener('click', (e) => { e.stopPropagation(); const H = document.documentElement, on = !H.classList.contains('cv-big'); if (on) { const hi = String(cv.src).replace(/([?&]s=)\d+/, '$1800'); if (hi !== cv.src) cv.src = hi; } H.classList.toggle('cv-big', on); }); } /* 형 2026-12-05: 표지를 누르면 크게, 다시 누르면 제자리 */ { const fe = document.createElement('div'); fe.id = 'pp-fmt'; document.body.appendChild(fe); }   /* 작은 앨범 표지 (형 2026-12-06: 형이 연필로 표시한 자리 — 세로는 아이콘 줄 위 왼쪽, 가로는 곡명 위 왼쪽) */
  /* 곡 목록 (형 2026-12-06): 아래 곡 칸을 누르면 전체 목록 — 짧게 누르면 열린 채로 골라 누름, 길게 누른 채 손가락을 옮겨 떼면 그 곡. 라디오·TV는 방송·채널 목록. 목록 줄은 숨겨 둔 #tstrip 그대로 씀 */
  { const now = pp.querySelector('.t-now'); let hold = 0, held = false, skip = false, hov = null;
    const tk = () => $('tstrip'), isOpen = () => !!(tk() && tk().classList.contains('open'));
    const hv = (b) => { if (b === hov) return; if (hov) hov.classList.remove('hov'); hov = b; if (hov) hov.classList.add('hov'); };
    const open = (on) => { const el = tk(); if (!el) return; if (!on) { el.classList.remove('open'); hv(null); return; }
      const r = now.getBoundingClientRect(); el.style.setProperty('--tk-b', Math.round(innerHeight - r.top + 8) + 'px'); const w = land() ? Math.min(r.width, 420) : r.width; el.style.setProperty('--tk-l', Math.round(r.right - w) + 'px'); el.style.setProperty('--tk-w', Math.round(w) + 'px'); /* 가로: 오른쪽 조작판 폭만큼 */
      el.classList.add('open'); const c = el.querySelector('.cur'); if (c) el.scrollTop = c.offsetTop - el.clientHeight / 2 + c.offsetHeight / 2; };
    now.addEventListener('pointerdown', () => { held = false; clearTimeout(hold); hold = setTimeout(() => { hold = 0; held = true; open(true); }, 280); });
    addEventListener('pointermove', (e) => { if (!held) return; const b = document.elementFromPoint(e.clientX, e.clientY); hv(b && b.closest ? b.closest('#tstrip button') : null); });
    addEventListener('pointerup', () => { if (hold) { clearTimeout(hold); hold = 0; } if (!held) return; held = false; skip = true; const b = hov; open(false); if (b) b.click(); }, true);
    addEventListener('pointercancel', () => { if (hold) { clearTimeout(hold); hold = 0; } if (held) { held = false; open(false); } }, true);
    now.addEventListener('click', () => { if (skip) { skip = false; return; } open(!isOpen()); });
    document.addEventListener('pointerdown', (e) => { if (isOpen() && !held && !e.target.closest('#tstrip') && !e.target.closest('.t-now')) open(false); }, true);
    document.addEventListener('click', (e) => { if (isOpen() && !held && e.target.closest && e.target.closest('#tstrip button')) setTimeout(() => open(false), 180); }); }
  // 처음엔 조작부를 꽉 채워 보여 주고(가까이), 단추로 전체 ↔ 가까이 (형 2026-12-02) — 둘 다 FREE라 돌려 볼 수 있음
  const FOCUS = { 'lpcompact': [0.03, -0.02, 0.70, 1.50], 'lpmodern': [0.01, 0.01, 0.77, 1.50], 'lpdj': [0.0275, 0.01, 0.77, 1.50], 'lpvintage': [0.01, 0.01, 0.77, 1.50], 'cd1': [0, -0.02, 0.66, 0.75], 'cd2': [0, -0.06, 0.66, 0.45], 'cd3': [0, -0.02, 0.30, 0.55], 'tape3': [0, -0.01, 0.30, 0.55], 'tape1': [0.068, 0.0, 0.42, 0.66], /* 조작부만 과감히: 스피커 구멍은 버림 (형 2026-12-02) */ 'tape2': [0, -0.10, 0.68, 0.30], 'radio': [0, -0.04, 0.63, 0.28], 'dab': [0.062, -0.03, 0.40, 0.30], 'tv1': [0, -0.08, 0.64, 0.10], 'tv2': [0, -0.06, 0.60, 0.10] } /* 형 2026-12-02: 기기가 화면 폭을 꽉 채우게 */;   // [x, y(앞 -), 크기(작을수록 가까이), 내려다보는 각도] — 조작에 필요한 부분이 다 들어오게 (형 2026-12-02: 바늘 들어 판에 놓기·버튼까지)
  const START = { 'lpcompact': [-0.01, -0.08, 0.78, 0.34, -0.55] /* LP 4: 앞면 조작부가 보이게 낮게 */, 'lpmodern': [-0.02, -0.093, 0.50, 0.44, -0.675], 'lpdj': [-0.0025, -0.093, 0.50, 0.44, -0.675] /* 형 2026-12-06 네 번째: 볼륨을 가로로 옮겨 겹침이 없어져 원래 각도로 (돌린 각도는 바늘 자리가 어두움). 돌린 각도 = [-0.02, -0.093, 0.42, 0.93, -0.75] / 형 2026-12-06 세 번째: 형 캡처(오른쪽) 각도로 — 두 번째 [.., 0.86, -0.97]는 너무 돌아감 / 형 캡처 2026-12-06: 바늘·볼륨이 겹쳐 조작이 헷갈림 → 더 돌리고 위에서 (옛 [-0.02, -0.093, 0.50, 0.44, -0.675]) */, 'lpvintage': [0.025, -0.10, 0.53, 0.41, -0.68] /* 형 2026-12-06: 원래 각도로 (돌린 각도 = [0.0, -0.10, 0.55, 0.93, -0.75]) */ /* 형 2026-12-06: LP 1과 같은 각도 (옛 [0.025, -0.10, 0.53, 0.41, -0.68]) */, 'cd1': [0.086, -0.095, 0.264, 0.77, 0.585], 'cd2': [-0.03, -0.07, 0.24, 0.50, 0.30], 'cd3': [0, -0.02, 0.26, 0.75, 0.35], 'tape3': [0, -0.01, 0.26, 0.75, 0.35] /* 형 캡처 2026-12-06 세로: 더 가까이 (12-05 [-0.035, -0.10, 0.30, 0.58, 0.28]) / 형 캡처 2026-12-05: 더 정면·조금 낮게 (옛 [-0.027, -0.093, 0.277, 0.692, 0.458]) */ /* CD: 형 캡처 2026-12-03 — 전원은 켜진 채라 안 보여도 됨, 재생 버튼·볼륨 쪽을 크게 */, 'tape1': [0.082, -0.055, 0.30, 0.99, 0], 'tape2': [-0.012, -0.10, 0.58, 0.75, 0.45] /* 형 캡처 2026-12-06 세로: 위에서 더 내려다봄 (12-05 [0.0, -0.10, 0.55, 0.50, 0.45]) / 형 2026-12-05: 비스듬히, 볼륨까지 보이게 조금 크게 (옛 [-0.06875, -0.139, 0.246, 0.50, 0]) */, 'radio': [0.02, -0.0785, 0.40, 0.025, 0.91] /* 형 2026-12-05: 조금 작게 — 왼쪽 볼륨이 화면 끝에 걸려 조작이 불편 (옛 [0.0405, -0.0785, 0.317, 0.025, 0.91]) */, 'dab': [0.0589, 0.0, 0.293, 0.3, 0], 'tv1': [-0.021, -0.04, 0.447, 0.1, 0], 'tv2': [0, -0.06, 0.429, 0.1, 0] /* 형 아이폰 캡처 2026-12-03 */ };   /* 형 2026-12-03 원리: ① 뒤 지평선 수평(도는 각도 -0.68) ② 판에 빛이 비쳐 홈이 보임(낮게 0.56) ③ 카트리지와 재생 버튼이 다 들어옴. LP 들어간 첫 화면: 톤암·버튼을 비스듬히 크게 (형 2026-12-03: 위에서 보면 어두워 바늘 놓을 곳이 안 보임, 이 각도는 조명이 받음). [x, y, 크기, 내려다보는 각도, 도는 각도] — TOP 등 고정 각도는 FOCUS 그대로 */
  const LAND = { 'lpcompact': [0.03, -0.12, 0.36, 0.30, -0.55], 'lpmodern': [-0.03, -0.11, 0.33, 0.44, -0.675], 'lpdj': [-0.0125, -0.11, 0.33, 0.44, -0.675], 'lpvintage': [-0.05, -0.12, 0.30, 0.41, -0.68], 'cd1': [0.08, -0.12, 0.23, 0.77, 0.75], 'cd2': [0.035, -0.05, 0.27, 0.55, 0.40], 'cd3': [-0.035, -0.055, 0.38, 0.60, 0.30] /* 형 2026-12-07 'CD3 가로는 조작이 힘듦': 너무 가까워 앞 단추가 아래 칸에 가렸음 → 기기 전체 (옛 [0, -0.02, 0.20, 0.60, 0.30]) */, 'tape3': [0, -0.01, 0.20, 0.60, 0.30] /* 형 캡처 2026-12-06 가로: 볼륨이 오른쪽 단추와 안 겹치게 (옛 [0.02, -0.06, 0.22, 0.55, 0.30]) / 형 캡처 2026-12-05: 더 정면·낮게·크게 (그 전: [0.0, -0.07, 0.30, 0.692, 0.458]) — 처음엔 오른쪽으로 (조작판 바로 앞까지), 세로와 같은 각도로 덜 옆에서 (옛 [0.06, -0.07, 0.26, 0.692, 0.65]) */, 'tape1': [0.05, -0.04, 0.22, 0.99, 0, 0.03], 'tape2': [0.0, -0.11, 0.36, 0.45, 0.38, 0.0] /* 형 캡처 2026-12-06 가로: 볼륨이 오른쪽 단추와 안 겹치게 왼쪽으로·위에서 (옛 [-0.06, -0.065, 0.38, 0.25, 0.3, 0.0]) */, 'radio': [0.03, -0.06, 0.33, 0.45, 0.3, 0.02], 'dab': [0.06, 0, 0.24, 0.35, 0.35, 0.0], 'tv1': [-0.021, -0.03, 0.34, 0.1, 0, -0.08], 'tv2': [0, -0.06, 0.34, 0.1, 0, -0.30] }; /* 형 2026-12-06 샘플: 재생부를 크게 키워 가장자리가 잘리는 구도 */   /* 아이폰 가로 첫 화면 (형 2026-12-05): 기기 전체가 오른쪽 조작판 왼쪽에 다 들어오게. 라디오·TV는 START 그대로 */
  const land = () => PHONE && innerWidth > innerHeight;
  try { const A = window.__apAngles || {}; for (const k in A.start || {}) START[k] = A.start[k]; for (const k in A.land || {}) LAND[k] = A.land[k]; } catch (e) {} /* 저장된 각도로 덮어씀 */
  const VSAV = Object.assign({ 'cd3_front_l': [-0.045, -0.045, 0.40, 0, 0], 'cd3_l45_l': [-0.015, -0.095, 0.40, 0, 0], 'cd3_r45_l': [-0.07, -0.03, 0.36, 0, 0] } /* 형 2026-12-07 'CD3 가로 조작 힘듦': 가로 고정 각도 기본 — 앞 단추가 아래 칸에 안 가리게. 형이 저장하면 그게 우선 */, (window.__apAngles && window.__apAngles.view) || {});   /* 아이폰 고정 각도 저장값 [x, y, 크기] (형 2026-12-07: 확대해서 맞춘 FRONT·R45·L45) */
  window.__vKey = () => devKey() + '_' + (view === 'phone' ? 'front' : String(view).replace(/^ph_/, '')) + (land() ? '_l' : '');
  window.__viewSaved = () => (view && VSAV[window.__vKey()]) || null;
  window.__apAngleSet = (mode, key, v) => { (mode === 'view' ? VSAV : mode === 'land' ? LAND : START)[key] = v; };
  const devKey = () => deck === 'lp' ? 'lp' + model : deck === 'cd' ? 'cd' + cdModel : deck === 'tape' ? 'tape' + tapeModel : deck === 'tv' ? 'tv' + tvModel : deck;
  let ppClose = true, ppKey = '', tw = 0;
  if (location.port === '8800') { /* '이 각도 저장' — AP 시험 앱에만 (형 2026-12-06). 손으로 맞춘 FREE 화면을 이 기기·모델·세로/가로 첫 화면으로 저장 */
    const sv = document.createElement('button'); sv.id = 'ap-save'; sv.textContent = (window.__t || ((x) => x))('Save angle'); sv.style.cssText = 'position:fixed;z-index:9;left:calc(env(safe-area-inset-left) + 12px);top:calc(env(safe-area-inset-top) + 64px);padding:7px 11px;font:600 12px/1 -apple-system,system-ui,sans-serif;color:#fff;background:rgba(0,0,0,.45);border:1px solid rgba(255,255,255,.7);border-radius:4px;-webkit-appearance:none';
    const say = (m) => { sv.textContent = m; clearTimeout(sv._t); sv._t = setTimeout(() => { sv.textContent = (window.__t || ((x) => x))('Save angle'); }, 2200); };
    sv.onclick = async (e) => { e.stopPropagation();
      if (view && PHONE) { const fx = (window.__viewSaved && window.__viewSaved()) || window.__focusOf(), key = window.__vKey(), r3 = (x) => Math.round(x * 1000) / 1000, v = [S.pan[0], S.pan[1], fx[2] * pinchK, 0, 0].map(r3);   /* 고정 각도: 지금 보이는 위치·크기를 그 각도의 기본으로 */
        try { const r = await fetch('/api/ap-angle', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode: 'view', key, v }) }); if (!r.ok) throw 0; window.__apAngleSet('view', key, v); pinchK = 1; vMoved = false; say('Saved · ' + key); } catch (er) { say('Save failed'); } return; }
      if (view) { say('FREE first'); return; }
      const r3 = (x) => Math.round(x * 1000) / 1000, mode = land() ? 'land' : 'start', key = devKey(), v = [S.pan[0], S.pan[1], freeK, S.el, S.az].map(r3); if (mode === 'land') v.push(r3(window.__landYOf()));
      try { const r = await fetch('/api/ap-angle', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode, key, v }) }); if (!r.ok) throw 0; window.__apAngleSet(mode, key, v); say('Saved · ' + key + (mode === 'land' ? ' landscape' : ' portrait')); } catch (er) { say('Save failed'); } };
    document.body.appendChild(sv); }
  const zm = document.createElement('button'); zm.id = 'pp-zm'; zm.className = 'pp-zm'; document.body.appendChild(zm);
  const zmIcon = () => { zm.innerHTML = ppClose ? '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg><span>Full</span>' : '<svg viewBox="0 0 24 24"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg><span>Controls</span>'; };
  const ppFocus = (close, snap) => { ppClose = close; zmIcon(); if (view) { const f = document.querySelector('#vw button[data-v=free]'); if (f) f.click(); }   // 둘 다 FREE
    const F0 = (land() && LAND[devKey()]) || START[devKey()] || FOCUS[devKey()] || [0, 0, 1, 0.6]; camT = { az: close ? F0[4] || 0 : 0, el: close ? F0[3] : 0.62 };   /* 전체: 조금 비스듬히 위에서, 확실히 멀리 */   /* 가까이: 앞에서 조금 내려다보게 — 조작부가 정면으로 */
    const F = F0, to = close ? [F[0], F[1], F[2]] : [0, 0, 1.5], from = [S.pan[0], S.pan[1], freeK], t0 = performance.now(); cancelAnimationFrame(tw);
    if (snap) { S.az = camT.az; S.el = camT.el; camT = null; S.pan = [to[0], to[1]]; freeK = to[2]; S.distK = S.shiftY = null; return; }   /* 기기를 바꿀 때는 움직임 없이 바로 그 각도 (형 2026-12-03) */
    const step = (t) => { const u = Math.min(1, (t - t0) / 450), e = u * u * (3 - 2 * u); S.pan = [from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e]; freeK = from[2] + (to[2] - from[2]) * e; if (u < 1) tw = requestAnimationFrame(step); }; tw = requestAnimationFrame(step); };
  zm.style.display = 'none'; /* '전체' 단추 뺌 (형 2026-12-02: 처음 화면이 이미 전체 — 의미 없음). 가까이·멀리는 손가락으로 */
  const FULL = { 'lpcompact': [0.66, 0.42], 'lpmodern': [0.72, 0.62], 'lpdj': [0.72, 0.62], 'lpvintage': [0.72, 0.62], 'cd1': [0.65, 0.50], 'cd2': [0.69, 0.45], 'cd3': [0.32, 0.60], 'tape3': [0.32, 0.60], 'tape1': [0.58, 0.45], 'tape2': [0.68, 0.42], 'radio': [0.63, 0.38], 'dab': [0.57, 0.40], 'tv1': [0.64, 0.22], 'tv2': [0.60, 0.22] };   // FREE 시작: [크기, 내려다보는 각도] — 화면 폭 가득
  window.__fullOf = () => FULL[devKey()] || [0.8, 0.5];
  window.__homeOf = () => (land() && LAND[devKey()]) || START[devKey()] || null;   /* FREE = 처음 들어왔을 때 각도. 형이 확정한 기기(LP 1·2)만, 나머지는 하나씩 보며 START에 추가 (형 2026-12-03) */
  window.__focusOf = () => FOCUS[devKey()] || [0, 0, 1, 0.6];
  window.__landYOf = () => { const v = LAND[devKey()]; return v && v[5] != null ? v[5] : 0.03; };   /* 가로 위아래 위치 (6번째 값, 라디오처럼 수평으로 볼 때) */
  window.__landKOf = () => LAND[devKey()] ? 1.3 : ({ tape2: 1.0 })[devKey()] || 1.3;   /* 가로 거리: 형 사진 보며 맞춘 구도 그대로 (잘리는 것 의도, 형 2026-12-06) */
  window.__ppTry = (x, y, k, el, az = 0) => { if (view) { const f = document.querySelector('#vw button[data-v=free]'); if (f) f.click(); } S.pan = [x, y]; freeK = k; camT = null; S.az = az; S.el = el; S.distK = S.shiftY = null; };   /* 점검용: 바로 그 자리로 */
  let ppLand = null; window.__ppSnap = () => { const k = devKey(), ld = land(); if (k === ppKey && ld !== ppLand) { window.__camLog && window.__camLog('snap rot ' + (ld ? 'L' : 'P') + ' view=' + (view || 'free')); ppLand = ld; if (!view) ppFocus(true, true); return; } /* 세로↔가로로 돌리면 그 방향의 첫 화면으로 */ if (k !== ppKey) { window.__camLog && window.__camLog('snap dev ' + k + ' ' + (ld ? 'L' : 'P')); ppKey = k; ppLand = ld; ppFocus(true, true); if (deck === 'lp' && parked) S.al = restA(); /* 톤암도 새 모델 거치 자리로 바로 */ } };   /* 매 장면 그리기 전에 확인 → 옛 각도가 한 장면도 안 보임 */ addEventListener('visibilitychange', () => { if (document.hidden || !(window.__apNative || (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.apNow))) return; ppFocus(true, true); if (window.__camLog) window.__camLog('home angle'); }); /* 형 2026-12-09: 설치한 앱으로 다시 들어오면(위젯 포함) 늘 형이 정한 FREE 첫 각도로. 곡목은 지금 재생 중인 그대로. 되돌리려면 이 줄 지우기 */   // 기기를 바꾸면 그 기기 조작부로
  const DEVS = [...document.querySelectorAll('#lpm button, #cdm button, #tpm button, #radm button, #tvm button')].filter((b) => !b.closest('#tvm, #radm') || DEMO);   /* 모델 단추만: LP 1·2 · CD 1·2 · TAPE 1·2 · RADIO 1·2 · TV 1·2 */
  const devName = () => { const on = document.querySelector('#lpm button.on, #cdm button.on, #tpm button.on, #radm button.on, #tvm button.on'); return on ? on.textContent : deck.toUpperCase(); };
  const ARC = (a0, a1, r = 40) => { const p = (a) => [50 + r * Math.cos(a), 50 + r * Math.sin(a)]; const [x0, y0] = p(a0), [x1, y1] = p(a1); return 'M' + x0.toFixed(2) + ' ' + y0.toFixed(2) + ' A' + r + ' ' + r + ' 0 ' + (a1 - a0 > Math.PI ? 1 : 0) + ' 1 ' + x1.toFixed(2) + ' ' + y1.toFixed(2); };
  const A0 = Math.PI / 2, SPAN = Math.PI * 5 / 3;   // 6시(0) → 4시(100%), 기기 노브와 같은 규칙
  const curVol = () => deck === 'tv' ? tvS.vol : RAD() ? (tuner.vol ?? 0.5) : (vol ?? 0.5);
  const setVolAny = (v) => { v = Math.max(0, Math.min(1, v)); if (deck === 'tv') tvSetVol(v); else if (deck === 'radio') radioSetVol(v); else if (deck === 'dab') dabVol(v); else setVol01(v); };
  const cycle = (sel, cur) => { const bs = [...document.querySelectorAll(sel)].filter((b) => getComputedStyle(b).display !== 'none'); /* 숨은 단추(TV의 TOP) 건너뜀 — TV가 FREE·FRONT만 돌던 것 (형 2026-12-02) */ const i = bs.findIndex((b) => b.classList.contains('on')); const nb = bs[(i + 1) % bs.length]; if (nb) nb.click(); };
  pp.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
    /* 네 칸 고정 (형 2026-12-03 그림): 누르면 바로 아래에 그 선택지 바 — 이미 고른 칸을 또 누르면 다음 것으로 */
    if (a === 'col') { openMonoPop(b); return; }   /* 형 2026-12-10: 색상 칸 = 배경 창(모션·바탕색) 바로 열기, 기기 마감(육각형)은 튜닝으로 */
    if (['dev', 'view', 'col', 'tune'].includes(a)) { if (tab !== a) { tab = a; drawOpt(); return; } if (a === 'tune') return;
      if (a === 'dev') { const ts = TYPES.filter((t) => modsOf(t[1]).length && /^(RADIO|TV)$/.test(t[0]) === BCAST(deck)), /* 같은 묶음끼리만 */ n = ts.findIndex((t) => t[0] === devType(devName())), id = ts[(n + 1) % ts.length][1], m = modsOf(id); (m[lastM[id] || 0] || m[0]).click(); }
      else if (a === 'view') cycle('#vw button[data-v]'); else if (a === 'look') cycle('#look button[data-t]');
      else { const bs = [...document.querySelectorAll('#skins button')].filter((b) => !b.dataset.p && !b.dataset.monoopen && !b.dataset.tune && !b.dataset.lbopen && !b.dataset.cartopen && !b.dataset.vcopen && !b.dataset.lid), k = bs.findIndex((b) => b.classList.contains('on')); if (bs.length) bs[(k + 1) % bs.length].click(); }
      setTimeout(drawOpt, 60); return; }
    if (deck === 'tv') { if (a === 'prev') tvTune(tvS.ch - 1); else if (a === 'next') tvTune(tvS.ch + 1); else if (a === 'play') { tvPower(!tvS.on); powerSnd(tvS.on); } else if (tvS.on) { tvPower(false); powerSnd(false); } }
    else if (RAD()) { if (a === 'prev') radioSeek(-1); else if (a === 'next') radioSeek(1); else if (a === 'play') { if (!tuner.on) { const st = tuner.station(); if (!st) tuner.tune(tuner.list[0].f); } powerSnd(tuner.power()); } else if (tuner.on) { tuner.power(false); powerSnd(false); } }
    else cdButton({ prev: 0, play: 1, stop: 2, next: 3 }[a]); });
  { let optT = 0; pp.addEventListener('pointerdown', () => { clearTimeout(optT); optT = setTimeout(() => { if (tab) { tab = ''; drawOpt(); } }, 10000); }, true); } /* 형 2026-12-11 '누르려니 사라짐': 3.5초 → 10초 */ /* 형 2026-12-10 '고른 뒤 남아 있는 게 보기 싫음': 마지막으로 만지고 3.5초 뒤 선택지 줄 저절로 숨김 (다시 누르면 다음 것은 그대로) */
  /* 재질 = 상자(면 명암), 색 = 같은 상자(면을 그 색으로, 형: 물방울은 안 어울려) — 왼쪽 두 칸과 같은 선 아이콘 (형 2026-12-03: 원형 말고 통일) */
  const lookSvg = (t) => { const f = t === '0' ? ['url(#lkg)', '#a3a3a7', '#58585c'] : t === '1' ? ['none', '#e4e4e6', 'none'] : ['none', 'none', 'none'];
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="lkg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#bdbdc1"/></linearGradient></defs><path fill="' + f[0] + '" d="M12 2.8l8 4.6-8 4.6-8-4.6z"/><path fill="' + f[1] + '" d="M4 7.4v9.2l8 4.6V12z"/><path fill="' + f[2] + '" d="M20 7.4v9.2l-8 4.6V12z"/></svg>'; };
  const clearSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 4v10l-8 4-8-4V7zM4 7l8 4 8-4M12 11v10"/><path style="opacity:.45" d="M12 3v10M4 17l8-4 8 4"/></svg>';   /* 투명 아이콘 (형 12/10 '네모 빼고 면 없이 선만, 뒤 선까지'): 테두리 네모가 '골라진 것'처럼 보여 헷갈림 → 뒤 모서리는 흐리게 */
  const colSvg = (st) => '<svg viewBox="0 0 24 24" aria-hidden="true" style="' + (st || '') + '"><path style="fill:color-mix(in srgb,var(--c) 82%,#fff)" d="M12 2.8l8 4.6-8 4.6-8-4.6z"/><path style="fill:var(--c)" d="M4 7.4v9.2l8 4.6V12z"/><path style="fill:color-mix(in srgb,var(--c) 72%,#000)" d="M20 7.4v9.2l-8 4.6V12z"/></svg>';
  /* SET 상자: 세 면을 서로 다른 색으로 — 기기 색 상자와 구별 (형 2026-12-07) */
  const setSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#e0621a" d="M12 2.8l8 4.6-8 4.6-8-4.6z"/><path fill="#1568dc" d="M4 7.4v9.2l8 4.6V12z"/><path fill="#d60f1c" d="M20 7.4v9.2l-8 4.6V12z"/></svg>';
  let optKey = '', tab = '';   /* 형 2026-12-10 '누르기 전엔 안 뜨는 게 맞다': 처음엔 아무 칸도 안 고름 → 선택지 줄 숨김 (예전 'dev') */ const lastM = {};   /* 기기마다 마지막에 고른 모델 기억 */
  const TYPES = [['LP', 'lpm'], ['CD', 'cdm'], ['TAPE', 'tpm'], ['RADIO', 'radm'], ['TV', 'tvm']];
  const modsOf = (id) => DEVS.filter((d) => d.closest('#' + id));
  /* 튜닝 칸 (형 2026-12-07): LP = 판 색·라벨·카트리지(·덮개) / CD = 디스크 인쇄·스테빌라이저(CD 1). 재킷·케이스 바닥은 아이폰에 원래 없음 */
  const TIC = { vc: '<circle cx="12" cy="12" r="9" fill="#fff"/><circle cx="12" cy="12" r="2.6" fill="#141416"/>', lb: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.4" fill="#fff"/>', cart: '<rect x="5" y="8" width="14" height="5"/><path d="M8 13v4"/>', lid: '<path d="M4 15V9.5L6 7h12l2 2.5V15Z"/><path d="M4 15h16"/>', cdpr: '<circle cx="12" cy="12" r="9" fill="#fff"/><circle cx="12" cy="12" r="1.8" fill="#141416"/>', stab: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5" fill="#fff"/>', tl: '<rect x="3.5" y="6.5" width="17" height="11" rx="1.5"/><rect x="6.5" y="8.5" width="11" height="3" fill="#fff"/>', ts: '<rect x="3.5" y="6.5" width="17" height="11" rx="1.5" fill="#fff"/><circle cx="9" cy="12.5" r="1.4" fill="none"/><circle cx="15" cy="12.5" r="1.4" fill="none"/>'  /* 형 2026-12-10 '아이콘 색 채움 확실하게': 반투명 → 흰색 꽉 채움, 판 구멍은 어둡게 */ }; /* 형 2026-12-10 '이렇게 쉽게 그릴 걸': 튜닝 칸도 마감 육각형처럼 단순한 흰 선 그림 (예전: 색·그림 동그라미) */
  const tuneItems = () => { try { return tuneList().map(([o, lab, inner]) => [o, lab, TIC[o] ? '<svg viewBox="0 0 24 24">' + TIC[o] + '</svg>' : inner]); } catch (e) { return []; } };   /* 처음 불릴 땐 아래 꾸미기 값이 아직 없을 수 있음 */
  const tuneList = () => deck === 'lp' ? [['vc', 'Record colour', '<i class="lbth vcth" style="' + vcStyle(lpVc) + '"></i>'], ['lb', 'Label', '<i class="lbth" style="' + lblStyle(lpLabel) + '"></i>'], ['cart', 'Cartridge', '<i class="lbth cartth">' + cartSvg(lpCart) + '</i>']].concat(LID_BTN ? [['lid', 'Dust cover', '<i class="lbth lidth">' + LID_SVG + '</i>']] : [])
    : deck === 'cd' ? [['cdpr', 'Disc print', '<i class="lbth vcth" style="' + cdPrStyle(cdPr) + '"></i>']].concat(cdModel === 1 ? [['stab', 'Stabilizer', '<i class="lbth cartth">' + stabSvg(cdStab) + '</i>']] : []) : deck === 'tape' ? [['tl', 'Label', '<i class="lbth ttth" style="' + tlStyle(tpLabel) + '"></i>'], /* 테이프 종류 칸은 뺌 (형 2026-12-07 '보이지도 않는데') — 다시 켜려면 이 줄과 #tune의 data-ttopen 단추, tpType 초기값을 되돌림 */ ['ts', 'Shell colour', '<i class="lbth ttth" style="' + tsStyle(tpShell) + '"></i>']] : [];
  const drawOpt = () => { const id = (TYPES.find((t) => t[0] === devType(devName())) || TYPES[0])[1], ms = modsOf(id); { const k = ms.findIndex((d) => d.classList.contains('on')); if (k >= 0) lastM[id] = k; }
    if (tab === 'col') tab = 'tune';   /* 형 2026-12-10: 색상 칸은 선택지 줄 없이 배경 창만 → 튜닝으로 (예전: 튜닝 없는 기기면 색상 칸, 튜닝 칸 흐리게) */ { const tt = $('pp-tune'); if (tt) tt.classList.remove('dim'); }
    const vis = (sel) => [...document.querySelectorAll(sel)].filter((b) => !(NO_TOP() && b.dataset.v === 'top') && !(NO_FRONT() && b.dataset.v === 'front'));
    const it = (o, lab, on, inner) => '<button data-o="' + o + '" aria-label="' + lab + '" class="' + (on ? 'on' : '') + '"><span class="oc">' + inner + '</span></button>' /* 형 2026-12-10 '아이콘 통일': 모든 선택지를 위 설정 단추와 같은 동그라미에 */, on = (b) => b.classList.contains('on');
    const L = tab === 'dev' ? ms.map((d, i) => it('md:' + DEVS.indexOf(d), 'Model ' + (i + 1), on(d), '<b class="mnum">' + (i + 1) + '</b>'))   /* 형 2026-12-10 '아이콘이 비슷한데 자리만 차지 → 1번': 모델은 숫자 칩 (그림 micSvg는 데스크탑 알약에만) */
      : tab === 'view' ? vis('#vw button[data-v]').map((b) => it('vw:' + b.dataset.v, b.textContent, on(b), '<svg viewBox="0 0 24 24">' + (IC['v_' + b.dataset.v] || '') + '</svg>'))
      : tab === 'look' ? vis('#look button[data-t]').map((b) => it('lk:' + b.dataset.t, b.textContent, on(b), lookSvg(b.dataset.t)))
      : !tab ? []
      : tab === 'tune' ? vis('#skins button').map((b, i) => [b, i]).filter(([b]) => !(b.dataset.monoopen || b.dataset.tune || b.dataset.cartopen || b.dataset.vcopen || b.dataset.lid || b.dataset.lbopen)).map(([b, i]) => it('cl:' + i, b.title || '', on(b), (b.dataset.s === 'clear' || b.dataset.w === 'clear') ? clearSvg : colSvg(b.getAttribute('style')))).concat(tuneItems().map(([o, lab, inner]) => it('tn:' + o, lab, false, inner)))   /* 형 2026-12-10 '육각형도 튜닝': 기기 마감(검정·흰색·나무·투명) 먼저, 그 뒤 판 색·라벨·카트리지 */
      : vis('#skins button').map((b, i) => it('cl:' + i, b.title || '', on(b), b.dataset.tune ? '<i class="lbth tuneth" style="' + tuneStyle() + '"></i>' : b.dataset.cartopen ? '<i class="lbth cartth">' + cartSvg(lpCart) + '</i>' : b.dataset.vcopen ? '<i class="lbth vcth" style="' + vcStyle(lpVc) + '"></i>' : b.dataset.lid ? '<i class="lbth lidth">' + LID_SVG + '</i>' : b.dataset.lbopen ? '<i class="lbth" style="' + b.getAttribute('style') + '"></i>' : b.dataset.monoopen ? setSvg : (b.dataset.s === 'clear' || b.dataset.w === 'clear') ? clearSvg : colSvg(b.getAttribute('style'))));
    const h = L.join(''); if (h + tab === optKey) return; optKey = h + tab; const el = $('pp-opt'); el.innerHTML = h;
    el.style.setProperty('--n', L.length); el.dataset.n = L.length; el.dataset.tab = tab; el.style.visibility = L.length ? '' : 'hidden'; el.style.setProperty('--i', ['dev', 'view', 'col', 'tune'].indexOf(tab)); pp.querySelectorAll('.t-ic').forEach((t) => t.classList.toggle('on', t.dataset.a === tab)); if (window.__fitOpt) window.__fitOpt(); if (tab === 'dev') { const o = el.querySelector('button.on'); if (o) o.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } };   /* 고른 번호가 늘 보이게 */
  $('pp-opt').addEventListener('click', (e) => { const b = e.target.closest('[data-o]'); if (!b) return; e.stopPropagation(); const [k, v] = b.dataset.o.split(':');
    if (k === 'md') DEVS[+v].click(); else if (k === 'vw') document.querySelector('#vw button[data-v="' + v + '"]').click(); else if (k === 'lk') document.querySelector('#look button[data-t="' + v + '"]').click(); else if (k === 'tn') { if (v === 'vc') openVcPop(b); else if (v === 'lb') openLabelPop(b); else if (v === 'cart') openCartPop(b); else if (v === 'lid') setLpLid(!lpLidOn); else if (v === 'cdpr') openCdPrPop(b); else if (v === 'stab') openStabPop(b); else if (v === 'tt') openTtPop(b); else if (v === 'tl') openTlPop(b); else if (v === 'ts') openTsPop(b); } else { const o = document.querySelectorAll('#skins button')[+v]; if (o) { if (o.dataset.tune) openTunePop(b); else if (o.dataset.lbopen) openLabelPop(b); else if (o.dataset.cartopen) openCartPop(b); else if (o.dataset.vcopen) openVcPop(b); else if (o.dataset.monoopen) openMonoPop(b); /* 아이폰: 보이는 SET 위에 창 (형 2026-12-07 상태바에 가림) */ else o.click(); } }
    setTimeout(drawOpt, 60); });
  const IC = {   /* 아이폰 네 칸 아이콘 (형 2026-12-03) — 24×24, 흰 선 */
    /* 기기·각도: 모두 선만, 같은 굵기, 폭 19 (형 2026-12-03: 통일) */
    LP: '<rect x="2.5" y="4.5" width="19" height="15" rx="2"/><circle cx="9.8" cy="12" r="5"/><circle cx="9.8" cy="12" r=".6"/><path d="M18 7.5v6l-2 2.5"/>',
    CD: '<rect x="2.5" y="4.5" width="19" height="15" rx="2"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.6"/>',
    TAPE: '<rect x="2.5" y="4.5" width="19" height="15" rx="2"/><circle cx="8" cy="11" r="2.1"/><circle cx="16" cy="11" r="2.1"/><path d="M10.1 11h3.8M6.5 19.5l1.3-3.2h8.4l1.3 3.2"/>',
    RADIO: '<rect x="2.5" y="7.5" width="19" height="12" rx="2"/><path d="M6 7.5L16 3.5"/><circle cx="8" cy="13.5" r="2.8"/><path d="M14 12h4.5M14 15.2h4.5"/>',
    TV: '<rect x="2.5" y="4.5" width="19" height="13" rx="2"/><path d="M15.5 4.5v13M18.5 8.4v.01M18.5 11.6v.01M7.5 17.5L6 20.5M16.5 17.5l1.5 3"/>',
    v_free: '<path d="M12 3l5 2.6v5.4l-5 2.6-5-2.6V5.6zM7 5.6l5 2.6 5-2.6M12 8.2v5.4"/><path d="M4.8 12.2c-1.5.8-2.3 1.7-2.3 2.6 0 2.5 4.2 4.3 9.5 4.3s9.5-1.8 9.5-4.3c0-.9-.8-1.8-2.3-2.6"/><path d="M10.2 21.4l2.4-2.3-2.4-2.3"/>',
    v_front: '<path d="M6 5.5h12l3.5 4.5h-19zM2.5 10v7.2c0 .7.6 1.3 1.3 1.3h16.4c.7 0 1.3-.6 1.3-1.3V10"/>',
    v_top: '<rect x="3.5" y="3.5" width="17" height="17" rx="2"/><circle cx="12" cy="12" r="5"/>',
    v_r45: '<path d="M8.5 12.6L2.5 8.4 14.5 5l7 3.8zM2.5 8.4v5.8l6 4.6v-6.2M8.5 18.8l13-4.4V8.8"/>',
    v_l45: '<path d="M15.5 12.6l6-4.2L9.5 5l-7 3.8zM21.5 8.4v5.8l-6 4.6v-6.2M15.5 18.8l-13-4.4V8.8"/>' };
  const devType = (n) => Object.keys(IC).slice(0, 5).find((k) => String(n).toUpperCase().startsWith(k)) || ({ lp: 'LP', cd: 'CD', tape: 'TAPE', radio: 'RADIO', dab: 'RADIO', tv: 'TV' })[deck] || 'LP';
  const setIc = (id, k, lab) => { const el = $(id); if (el.dataset.k === k && el.getAttribute('aria-label') === lab) return; el.dataset.k = k; el.setAttribute('aria-label', lab); /* 위 네 칸은 글자, 아래 선택지는 아이콘 (형 2026-12-03: 모두 아이콘이면 뭐가 뭔지 모름) */ el.innerHTML = '<b></b>'; el.firstChild.textContent = id === 'pp-dev' ? k : lab.toUpperCase(); };
  let lastT = '', lastCol = '';
  /* Roon 작곡가 (형 2026-12-06): Roon 둘째 줄 'Heinz Holliger / Basel Chamber Orchestra / Robert Schumann' 중 성이 앨범 제목('Schumann: …')에 나오는 이름. 올려 둔 판을 Roon이 틀고 있을 때만 */
  const roonOn = () => !!(now && now.ok && now.line2 && album && album.title && norm(now.line3) === norm(album.title));
  const roonNames = () => String(now.line2).split(' / ').map((x) => x.trim()).filter(Boolean);
  const roonWords = (x) => String(x || '').split(/[^\p{L}\p{N}]+/u).map(norm).filter(Boolean);
  const roonIsComp = (x) => { const sur = norm(x.split(/\s+/).pop()), T = String(album.title), k = T.indexOf(':'); if (sur.length < 3) return false;
    if (k > 0 && roonWords(T.slice(0, k)).includes(sur)) return true;   /* 'Schumann: …' 앞부분 = 작곡가 (Janácek/Janáček 같은 표기 차이도 같게) */
    if (String(album.artist || '').split(/\s*[\/,;&]\s*/).map(norm).includes(norm(x))) return false;   /* 'A Lindberg Extravaganza'처럼 제목의 이름이 앨범 연주자면 작곡가 아님 */
    return roonWords(T).includes(sur); };
  const roonComp = () => (roonOn() ? roonNames().filter(roonIsComp).join(' · ') : '') || amComp();
  function amComp() { return AM && now && now.ok && now.composer && album && norm(now.line3 || '') === norm(album.title || '') ? String(now.composer) : ''; } /* 형 2026-12-10 '디스커버리 곡에 작곡가 이름이 안 보임': Apple Music 곡 정보의 작곡가 */   /* 앨범 제목 전체에서 성을 찾음 — 앨범 연주자가 작곡가인 판도 많음 */
  const roonPerf = () => { if (amComp()) return String(album.artist || ''); if (!roonOn()) return ''; const n = roonNames(), p = n.filter((x) => !roonIsComp(x)); return p.length ? p.slice(0, 2).join(', ') : String(album.artist || ''); };   /* 연주자 이름이 없으면 앨범 연주자 */   /* 셋째 줄: 작곡가 뺀 연주자 앞 둘 (형 2026-12-06) */
  const popArt = () => String(window.__demoArtist || roonPerf() || (album && album.artist) || $('h-al').textContent || ''); /* 가수 (작곡가 없는 판의 윗줄) */
  /* 형 2026-12-09 '앨범은 위에 올려놓지만 지금 재생되는 곡은 아래에': 고른 Roon 판을 올려만 둔 동안(바늘 전) 아래 칸은 지금 Roon에서 나오는 곡·작은 표지·앨범 */
  const pendNow = () => !!(album && album.pend && deck === 'lp' && now && now.ok && now.line1 && (now.state === 'playing' || now.state === 'paused') && norm(now.line3 || '') !== norm(album.title || ''));
  setInterval(() => { const PN = pendNow(); const t = PN ? String(now.line1) : (deck === 'tv' || RAD()) ? $('h-tt').textContent : [window.__demoWork, $('i-nt').textContent || $('h-tt').textContent].filter(Boolean).join(' · ');   /* 윗줄: 작곡가 풀네임 · 곡명 (형 2026-12-03) */
    { const PT = document.documentElement.classList.contains('pt'), rd = deck === 'tv' || RAD(), nt = PN ? String(now.line1) : $('i-nt').textContent || $('h-tt').textContent, cp0 = PN ? String(now.line2 || '').split(' / ').slice(0, 2).join(', ') : rd ? '' : (window.__demoComposer || roonComp()), key = (PT ? 'P' : 'L') + t + '|' + cp0 + '|' + nt + '|' + popArt(); let cp = cp0 || (rd || PN ? '' : popArt()); /* 형 2026-12-07 범용: 작곡가가 없으면(팝·재즈 등) 윗줄 = 가수 */
      if (key !== lastT) { lastT = key; const el = $('pp-t');
        if (PT) { /* 세로 (형 2026-12-06): 1줄 작곡가 풀네임 / 2줄 곡명 — 길면 작품명 쪽만 줄이고 악장은 끝까지 / 3줄 연주자·시간 */
          let w = '', m = rd ? t : nt.replace(/^\d+-\d+\s+/, ''); if (!rd) { if (window.__demoComposer) w = window.__demoPiece || ''; else { const sur = cp ? cp.split(' · ').map((c) => norm(c.split(/\s+/).pop())) : [], ps = []; m.split(': ').forEach((x) => { if (!sur.includes(norm(x)) && !ps.some((y) => norm(y) === norm(x))) ps.push(x); });   /* 'Janáček:' 같은 작곡가 성·같은 말 반복은 뺌 */
            let k = ps.findIndex((x, ix) => ix > 0 && /^(?:[IVXLC]+\.|No\.|\d+\.)\s/.test(x)); if (k < 0) k = ps.length - 1;   /* 악장(I. / No. / 1.)이 시작되는 곳에서 나눔, 없으면 마지막 */
            w = ps.slice(0, k).join(': '); m = ps.slice(k).join(': ') || m; } } /* 디스크 번호(2-5) 빼고, 'Stockhausen: 곡'처럼 앞이 작곡가 성이면 작품 아님 */ /* 윗줄 작곡가 이름만, 가운데 줄 '작품: 악장' 전체 — 길면 작품 쪽만 …, 악장은 끝까지 (형 2026-12-06 둘째 수정) */
          el.textContent = ''; if (w) { const a = document.createElement('i'); a.className = 'pw'; a.textContent = w + ':\u00a0'; el.appendChild(a); } const b = document.createElement('i'); b.className = 'pm'; b.textContent = m; el.appendChild(b);
          $('pp-cp').textContent = cp; el.parentNode.classList.remove('flow'); }
        else { el.textContent = t; $('pp-cp').textContent = ''; el.parentNode.classList.toggle('flow', el.scrollWidth > el.parentNode.clientWidth); el.style.setProperty('--d', Math.max(8, t.length * 0.28) + 's'); } } } /* 가로: 예전처럼 한 줄 */
    { const al = PN ? String(now.line3 || '') : deck !== 'tv' && !RAD() && !(window.__demoComposer || roonComp()) && album && album.title ? String(album.title) /* 작곡가 없는 판: 아랫줄 = 앨범 제목 (형 2026-12-07 범용) */ : (deck !== 'tv' && !RAD() && (window.__demoArtist || roonPerf())) || (deck === 'tv' && tvAm() && tvS.on && tvO && tvO.amT ? 'Apple Music' + (tvO.amA ? ' · ' + tvO.amA : '') : '') || $('h-al').textContent; /* 아랫줄: 가수 */   /* 아랫줄: 연주자 */ if ($('pp-al').textContent !== al) $('pp-al').textContent = al; }
    { const cv = $('pp-cv'), u = PN ? (now.image ? RL + '/img?key=' + now.image + '&s=300' : '') : deck !== 'tv' && !RAD() ? $('i-cv').getAttribute('src') || '' : RAD() && window.__amSt && window.__amSt.id === 'disc' && window.__discInfo ? ((window.__discInfo() || {}).img || '') : ''; if (cv.dataset.s !== u) { cv.dataset.s = u; if (u) cv.src = u; cv.style.display = u ? '' : 'none'; if (!u) { document.documentElement.style.setProperty('--cvp', '4px'); document.documentElement.style.setProperty('--cvr', '0px'); document.documentElement.classList.remove('cv-on'); } }
      if (u) { const L0 = land(), LR = L0 && deck === 'lp', L = L0 && !LR, ic = $('pp-opt').querySelector('button'), r = L ? $('pp-t').getBoundingClientRect() : (ic || pp).getBoundingClientRect(), Z = L0 ? Math.round(innerHeight * 0.24) : 76;
        let z = Z, xx = L ? Math.round(innerWidth * 0.07) : Math.round(pp.getBoundingClientRect().left), yy = L ? r.bottom - z : r.top - z - 16;   /* 세로: 아래 음질 글자 자리(14px)만큼 위로 */
        if (!L0) { const tr = pp.querySelector('.t-now').getBoundingClientRect(); z = Math.max(44, Math.min(72, Math.round(tr.height - 6))); xx = Math.round(tr.left); yy = tr.top + (tr.height - z) / 2; }
        else { const tr = pp.querySelector('.t-now').getBoundingClientRect(); z = Math.max(40, Math.min(56, Math.round(tr.height + 14))); xx = Math.round(tr.left); yy = tr.top + (tr.height - z) / 2; }   /* 형 2026-12-06 밤: 가로도 표지를 곡명 바로 앞에 (LP 포함) */   /* 형 2026-12-06: 세로는 표지를 곡목 바로 앞(왼쪽)에 — 기기마다 여기저기 가던 것 하나로 */
        if (LR && window.__cvOldLand) { /* (옛 방식, 꺼 둠) 형 2026-12-06: LP 가로는 표지가 턴테이블을 가려서 오른쪽 빈 곳 — 기기 아이콘 위, 오른쪽 끝 맞춤. 위 단추와 사이가 좁으면(사파리 주소창) 단추 왼쪽에 */
          const hb = ($('hpbtn') || pp).getBoundingClientRect(), sb = ($('stbtn') || pp).getBoundingClientRect(), fit = Math.round(r.top - sb.bottom - 36);
          if (fit >= 60) { z = Math.min(Z, fit); xx = Math.round(pp.getBoundingClientRect().right) - z; yy = r.top - 24 - z; }
          else { z = Math.max(36, Math.min(Z, Math.round(r.top - 12 - hb.top))); xx = Math.round(hb.left) - 12 - z; yy = hb.top; } }
        const x = xx + 'px', y = Math.round(yy) + 'px', w = z + 'px', xl = Math.round(innerWidth * 0.07);   /* 형 2026-12-06: 가로 = 아랫선을 곡명 줄 아랫선에 맞춤(곡명은 표지 오른쪽부터), 세로 = 아이콘 바로 위, 작게 */
        document.documentElement.style.setProperty('--cvp', L0 ? '4px' : z + 14 + 'px'); document.documentElement.style.setProperty('--cvr', L0 ? z + 12 + 'px' : '0px'); /* 가로: 곡명은 표지 오른쪽 12px부터 */   /* 곡명 줄 왼쪽 끝에서 표지 오른쪽+12까지 비움 */ document.documentElement.classList.toggle('cv-on', L0);   /* 형 2026-12-06: 세로 = 기기 아이콘 바로 위, 가로 = 곡명 바로 위, 왼쪽 7% */
        { const fe = $('pp-fmt'), fl = L0 ? xx + z + 12 + 'px' : x, fw = 'auto', ft = L0 ? Math.round(pp.querySelector('.t-now').getBoundingClientRect().bottom - 1) + 'px' : Math.round(yy) + z + 3 + 'px'; /* 형 2026-12-08: 가로는 곡명 아래, 앨범 그림 오른쪽 (전엔 표지 위) */ fe.classList.toggle('fmt-land', L0); if (fe.style.left !== fl || fe.style.top !== ft || fe.style.width !== fw) { fe.style.left = fl; fe.style.top = ft; fe.style.width = fw; } } if (cv.style.left !== x || cv.style.top !== y || cv.style.width !== w) { cv.style.left = x; cv.style.top = y; cv.style.width = cv.style.height = w; } } }   /* 음반 이름은 지금 곡 칸 위 줄로 (형 2026-12-02: 타이틀 위치 애매) */
    const sp = $('h-tm').querySelectorAll('span'); { const tm = sp.length ? sp[sp.length - 1].innerHTML : '', fm = (now && now.ok && now.state !== 'stopped' && deck !== 'tv' && !RAD() && now.format) || '', h = (sideOn() && tm ? 'SIDE ' + (lpSide ? 'B' : 'A') + ' · ' : '') + tm; /* 형 12/12: 면은 라벨 대신 시간 앞에 */ { const fe = $('pp-fmt'), k = (window.apAlbumKind() || {}).kind, sn = k === 'demo' ? 'Demo' : k === 'roon' ? 'Roon' : '', sn0 = deck === 'tv' || RAD() ? '' : sn || (AM || k === 'apple' ? 'Apple Music' : ''), ft = !fm ? (sn0 ? '<span class="src-en">' + sn0 + '</span>' : '') /* 형 12/11 '아이폰에선 Apple인지 Roon인지 안 보임': 멈춰 있거나 음질 정보가 없어도 출처는 늘 */ : sn ? '<span class="src-en">' + sn + '</span> · ' + String(fm).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]) : String(fm).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]).replace(/^Apple Music/, '<span class="src-en">Apple Music</span>'); if (fe.innerHTML !== ft) fe.innerHTML = ft; }   /* 형 2026-12-08: 음질 줄 앞에 지금 출처(Demo·Roon, 영어로만). Apple Music은 음질 대신 이름이 이미 나옴. 한 줄 'Roon · FLAC 24/96' */   /* 형 2026-12-06: 음질은 앨범 그림 아래 작게 */ if ($('pp-tm').innerHTML !== h) $('pp-tm').innerHTML = h; }   /* 시간 앞에 포맷 (형 2026-12-06: 중요한 정보) */ $('pp-bar').style.width = $('i-bar').style.width;
    const vo = document.querySelector('#vw button.on'), lo = document.querySelector('#look button[data-t].on'); setIc('pp-dev', devType(devName()), devName()); setIc('pp-view', 'v_' + (vo ? vo.dataset.v : 'free'), vo ? vo.textContent : 'FREE');
    { const on = document.querySelector('#skins button.on') || document.querySelector('#skins button'); if (on) { $('pp-col1').setAttribute('aria-label', 'Scene');   /* 형 2026-12-10: 색상 칸 이름 Scene(한국어 배경) */ } } drawOpt();
  }, 400); } /* 아이폰 세로 (형 2026-12-02: 돌리지 않고 세로로 쓰는 게 기본) */
if (PHONE) document.querySelectorAll('#cdm [data-cm]').forEach((b) => { b.textContent = 'CD ' + b.dataset.cm; }); if (PHONE) document.querySelectorAll('#tpm [data-tm]').forEach((b) => { b.textContent = 'TAPE ' + b.dataset.tm; }); if (PHONE) document.querySelectorAll('#tvm [data-vm]').forEach((b) => { b.textContent = 'TV ' + b.dataset.vm; }); if (PHONE) document.querySelectorAll('#lpm [data-m]').forEach((b) => { b.textContent = b.dataset.m === 'vintage' ? 'LP 2' : b.dataset.m === 'dj' ? 'LP 3' : b.dataset.m === 'compact' ? 'LP 4' : 'LP 1'; }); if (PHONE) document.querySelectorAll('#radm [data-d]').forEach((b) => { b.textContent = b.dataset.d === 'dab' ? 'RADIO 2' : 'RADIO 1'; }); /* 아이폰: LP 1 · LP 2 (형 2026-11-30) */
if (PHONE || ((DEMO || NOWM || RPEND || Q.get('id')) && !MINI)) { /* 앨범 단추 — 데스크탑도 (형 2026-12-03: 작품별 독립 앨범을 고르게) */ /* 앨범 단추 (형 2026-12-02): 눈 자리에 앨범 아이콘 → 판이 올라오고, 위에 출처(Roon · Local · Demo), 고르면 같은 판 아래로 목록. 기기가 주인공이라 기기 화면 안에서 앨범을 가져옴 */
    const ab = document.createElement('button'); ab.type = 'button'; ab.id = 'albtn'; ab.className = 'albtn'; ab.setAttribute('aria-label', 'Albums');
    ab.innerHTML = '<svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20zm0 7.2a2.8 2.8 0 1 1 0 5.6a2.8 2.8 0 1 1 0-5.6z"/></svg>'; document.body.appendChild(ab);
    const al = document.createElement('div'); al.id = 'al-sheet'; al.className = 'al-sheet'; document.body.appendChild(al);
    let LOCON = false; try { LOCON = localStorage.getItem('apLocalTab') === '1'; } catch (e) {} /* 형 2026-12-06: '내 파일' 칸은 숨김 — 내 파일은 Roon 칸에 합쳐 보임. 다시 켜려면 localStorage apLocalTab = '1' */ const SRC = [['apple', 'Apple Music'], ['roon', 'Roon'], ['demo', 'Demo'], ['picks', 'Explore'] /* 형 2026-12-11 '명반 아냐, 굳이 쓴다면 탐험': Essentials → Explore */, ['my', 'My Albums'] /* 형 12/11 '내 앨범 위치는 탐험 다음에' */ /* 명반 — 형 2026-12-11: 데모 옆, 안에 앨범·클래식·Discovery 세 칸 */, ['local', 'Local']] /* 형 2026-12-07: 순서 Apple Music · Roon · 데모 */.filter(([k]) => k !== 'local' || LOCON); /* 형 2026-12-06: 데모/Apple Music/Roon/내 파일 — 스트리밍은 Apple도 포함이라 Roon으로. Apple Music은 Roon과 호환 안 됨, 앱에서 다음 주 이후 (지금은 자리만) */ const APL = 'Apple Music is coming soon.'; const SRCI = { my: '<svg class="si" viewBox="0 0 24 24"><path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z"/></svg><span>My Albums</span>', disc: '<svg class="si" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/></svg><span>Discovery</span>', picks: '<svg class="si" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7.6l1.3 2.7 3 .4-2.2 2.1.5 3-2.6-1.4-2.6 1.4.5-3-2.2-2.1 3-.4z"/></svg><span>Explore</span>', demo: '<svg class="si" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.2"/></svg><span>Demo</span>', apple: '<svg class="si f" viewBox="0 0 24 24"><path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"/></svg><span class="nt">Music</span>', roon: '<svg class="si f rw" viewBox="0 8.3 24 7.4"><path d="M3.29045 9.19816c.138-.02376.23432-.17068.23432-.32064a.31246.31246 0 0 0-.18305-.299s-.0877-.05976-.5772-.05976C1.05931 8.51876 0 9.59844 0 11.3365v3.79832a.35555.35555 0 0 0 .71104 0v-3.79832c0-1.37753.84717-2.1881 2.1359-2.1362.08608.00351.3352.0243.4435-.00213zm17.89042-.69322c-1.64076 0-2.8316 1.19085-2.8316 2.83161v3.79832a.35555.35555 0 1 0 .71103 0v-3.79832c0-1.22151.89185-2.10808 2.12057-2.10808 1.22158 0 2.10815.88657 2.10815 2.10808v3.79832a.35549.35549 0 1 0 .71098 0v-3.79832c0-1.64076-1.18557-2.8316-2.81913-2.8316Zm-6.89807 0c-1.83654 0-3.3305 1.57798-3.3305 3.51768 0 1.91213 1.49402 3.4678 3.3305 3.4678 1.84333 0 3.34306-1.55567 3.34306-3.4678 0-1.9397-1.49967-3.51768-3.34306-3.51768zm2.61953 3.51768c0 1.53385-1.17514 2.78167-2.61953 2.78167-1.44438 0-2.61953-1.24788-2.61953-2.78167 0-1.56136 1.17515-2.83161 2.61953-2.83161 1.44439 0 2.61953 1.27024 2.61953 2.83161zM6.87328 8.50494c-1.83654 0-3.33063 1.57798-3.33063 3.51768 0 1.91213 1.49409 3.4678 3.33063 3.4678 1.84334 0 3.343-1.55567 3.343-3.4678 0-1.9397-1.49966-3.51768-3.343-3.51768zm2.61947 3.51768c0 1.53385-1.17514 2.78167-2.61953 2.78167-1.44438 0-2.61953-1.24788-2.61953-2.78167 0-1.56136 1.17515-2.83161 2.61953-2.83161 1.44439 0 2.61953 1.27024 2.61953 2.83161z"/></svg>' }; /* 형 2026-12-06: 칸 앞에 로고 — 데모 음반, Apple Music = 애플 로고 + Music, Roon = roon 글자 로고 (Simple Icons 모양) */ /* 형 2026-12-05: Roon → Streaming(Roon의 Qobuz·TIDAL 하트), Local = 내 음악 폴더 */ /* 지금은 Demo가 맨 앞 (형 2026-12-04), 나중에 Roon이 메인 */
    let src = (() => { try { const v = localStorage.getItem('apAlSrc'); if (['my', 'apple', 'roon', 'demo', 'picks'].includes(v)) return v; } catch (e) {} return ''; })() || (NOWM || RPEND ? 'roon' : !DEMO && Q.get('id') ? 'local' : 'demo'); /* 형 2026-12-11 '닫고 다시 열면 마지막에 열었던 칸': 마지막으로 누른 칸(apAlSrc) 먼저 */ /* 지금은 Demo부터 (형 2026-12-04), Roon 앨범이 올라가 있으면 Roon */
    /* Roon 칸 (형 2026-12-04): Qobuz 하트 최근 50장 + 검색. 고르면 Roon에서 틀고 지금 나오는 음반으로 방을 다시 엶(now=1) */
    let rnAll = null, rnPaths = null, rnP = null, lcQ = '', alS = 'recent'; const FAVP = ['Qobuz', 'My Qobuz', 'Favorite Albums'], STREAMS = /^(qobuz|tidal|kkbox|nugs)/i; /* Roon 지원 스트리밍 (형 캡처 2026-12-05): TIDAL·Qobuz·KKBOX·nugs. Dropbox는 저장소라 내 파일 쪽 */ /* 스트리밍 칸: Roon 메뉴의 하트 앨범 자리(rnPaths) — Qobuz·TIDAL 둘 다 있으면 합침 (형 2026-12-05) */ try { alS = localStorage.getItem('apAlSort') || 'recent'; } catch (e) {} /* 정렬: 최근 추가·제목·연주자 (형 2026-12-05) — 제목·연주자는 하트 전체를 받아 정렬 */
    let rnL = null, rnQ = '', rnBusy = false, rnErr = '', rnT = 0, rnEnd = true, rnMB = false, lcN = 100, alV = 'grid'; try { alV = localStorage.getItem('apAlView') === 'list' ? 'list' : 'grid'; /* 기본은 격자 (형 2026-12-05) */ } catch (e) {} al.dataset.v = alV; /* 형 2026-12-05: 아이폰 판도 목록/격자, 100장씩 — 내리면 100장 더 */ const alRowH = (x, a) => '<button class="al-row" ' + a + '><span class="al-cv">' + (x.img ? '<img alt="" loading="lazy" src="' + esc(x.img) + '">' : '') + '</span><span class="al-tx"><b>' + esc(x.title) + '</b><i>' + esc(x.artist) + '</i></span></button>';
    const rnName = (t) => String(t || '').replace(/\[\[\d+\|([^\]]*)\]\]/g, '$1').replace(/\s+/g, ' ').trim();
    const rnImg = (k) => (k ? (window.apHome ? O + '/rl' : window.apConnBase() || O + '/rl') + '/img?key=' + k + '&s=160' : ''); /* 공개: Connect 표지 */
    const rnPost = (u, b) => fetch((!DEMO && u.startsWith('/rl/') ? RL + u.slice(3) : O + u), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }).then((r) => r.json());
    const rnFav = (c, i, p) => ({ title: c.title, artist: rnName(c.subtitle), img: rnImg(c.image_key), u: '/rl/library/favorites/play', b: { n: i, title: c.title, path: p || FAVP } });
    /* Roon 라이브러리 전체 (형 2026-12-06): 내 파일 + 스트리밍 하트를 한 목록으로, 장르 묶음. Connect 0.2.4의 /library/albums (조각으로 받음). 옛 Connect면 rlib = false → 하트만(예전 방식) */
    let rlib = null, rlibErr = '', rlibMsg = '', rlibRun = 0, alG = '', rlibGC = null; const rlibW = [];
    const rlibGet = (u) => fetch((!DEMO ? RL : O + '/rl') + u, { cache: 'no-store' }).then((r) => (r.status === 404 ? { old: 1 } : r.json()));
    const rlibTell = () => dispatchEvent(new Event('aprlib'));
    function rlibLoad(cb, mode) { if (rlib && !mode) return cb && cb(); if (cb) rlibW.push(cb); if (rlibRun) return; rlibRun = 1; rlibErr = '';
      const fin = () => { rlibRun = 0; rlibMsg = ''; rlibW.splice(0).forEach((f) => f()); rlibTell(); };
      (async () => { try { let d = await rlibGet('/library/albums' + (mode === 'refresh' ? '?refresh=1' : ''));
          if (d && d.old) { rlib = false; return fin(); }
          for (let i = 0; d && d.ok && d.building && !d.parts && i < 60; i++) { rlibMsg = 'Reading your Roon library… The first time takes a minute or two.'; rlibTell(); await new Promise((r) => setTimeout(r, 5000)); d = await rlibGet('/library/albums'); }
          if (!d || !d.ok || !d.parts) throw 0; let A = d.albums;
          for (let p = 1; p < d.parts; p++) { const e = await rlibGet('/library/albums?part=' + p); if (!e || !e.ok) throw 0; A = A.concat(e.albums); }
          const T = d.tags.map((t) => t.split('|')), P = d.paths; rlibGC = null;
          rlib = A.map(([t, a, k, g, h, p, n]) => ({ title: t, artist: rnName(a), img: rnImg(k), g: g.map((i) => T[i]), h, n, path: P[p] }));
          if (d.building) setTimeout(() => rlibLoad(null, 'again'), 90000); /* 뒤에서 새로 정리 중이면 다 된 뒤 다시 받음 */
        } catch (e) { if (!rlib) rlibErr = (await roonWhy()) || 'Could not read the Roon library.'; } fin(); })(); }
    const rlibGenres = () => { if (rlibGC) return rlibGC; const c = {}; (rlib || []).forEach((x) => { if (!x.g.length) c['-'] = (c['-'] || 0) + 1; const seen = {}; x.g.forEach(([g, sub]) => { if (!seen[g]) { seen[g] = 1; c[g] = (c[g] || 0) + 1; } const k = g + '|' + sub; if (sub && !seen[k]) { seen[k] = 1; c[k] = (c[k] || 0) + 1; } }); });
      return (rlibGC = Object.keys(c).filter((k) => k !== '-' && !k.includes('|')).sort((x, y) => c[y] - c[x]).flatMap((g) => [[g, g + '  ' + c[g].toLocaleString('en-US')], ...Object.keys(c).filter((k) => k.startsWith(g + '|')).sort((x, y) => c[y] - c[x]).map((k) => [k, '   ' + k.split('|')[1] + '  ' + c[k].toLocaleString('en-US')])]).concat(c['-'] ? [['-', 'No genre']] /* 장수는 고르면 옆에 나옴 — 글자만이라야 번역됨 */ : [])); };
    const rlibIn = (x, G) => !G || (G === '-' ? !x.g.length : x.g.some(([g, sub]) => (G.includes('|') ? g + '|' + sub === G : g === G)));
    const rlibHs = (a, b) => (a.h < 0 ? 1e9 : a.h) - (b.h < 0 ? 1e9 : b.h); /* 하트 최근 순 → 나머지 */
    const rlibB = (x) => ({ n: x.n, title: x.title, path: x.path, artist: x.artist }); window.__apRoonLib = () => new Promise((r) => rlibLoad(() => r(rlib ? rlib.map((x) => ({ title: x.title, artist: x.artist, img: x.img, g: (x.g || []).map((y) => y[0]), h: x.h, b: rlibB(x) })) : null))); /* 내 앨범 시험 채우기용 (형 12/11) */
    async function rnFind() { if (rnPaths) return rnPaths; /* 스트리밍 칸 (형 2026-12-05): Roon 메뉴에서 Qobuz·TIDAL 등의 하트 앨범 자리를 찾음 — 예) Qobuz › My Qobuz › Favorite Albums */ const ex = (p) => rnPost('/rl/library/explore', { path: p, max: 60 }); const r = await ex([]); if (!r || !r.ok) throw new Error('roon'); const out = [];
      for (const t of r.items.map((x) => x.title).filter((t) => STREAMS.test(t))) { try { const a = await ex([t]); const my = (a.items || []).find((x) => /^my\b|favou?rit|collection/i.test(x.title)); if (!my) continue; const b = await ex([t, my.title]); const al = (b.items || []).find((x) => /album/i.test(x.title)); if (al) out.push([t, my.title, al.title]); } catch (e) {} } return (rnPaths = out); } const rnList = () => { const el = al.querySelector('.al-list'); if (el && src === 'roon') { el.innerHTML = rnBody(); const so = al.querySelector('.al-sort:not(.al-gen)'); if (so) so.outerHTML = alSortH(); const cn = al.querySelector('.al-cnt'); if (cn) cn.textContent = rnL && rlib ? (rnAll || rnL).filter((x) => !x.hdr).length /* 장르 제목 줄은 안 셈 (2026-12-08 점검) */.toLocaleString('en-US') + ' albums' : ''; } };
    const alCo = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true }), alKey = (x) => String(alS === 'artist' ? x.artist : x.title).replace(/^[^\p{L}\p{N}]+/u, '').replace(/^(the|a|an)\s+/i, ''), alCmp = (a, b) => alCo.compare(alKey(a), alKey(b)) || alCo.compare(a.title, b.title);
    let rnRs = null;
    /* 장르별 (형 2026-12-07): 첫 장르로 묶고 장르 이름을 제목 줄로. 장르 안에서는 최근 순 */
    const alGk = (x) => { const G = alG && !alG.includes('|') && alG !== '-' ? alG : ''; const h = G ? x.g.find(([g]) => g === G) : x.g[0]; return h ? (G && h[1] ? h[1] : h[0]) : ''; };
    const alGrp = (M, order) => { const B = new Map(); M.forEach((x) => { const k = x.gk || ''; if (!B.has(k)) B.set(k, []); B.get(k).push(x); }); const K = [...B.keys()].sort((a, b) => (!a) - (!b) || (order.indexOf(a) < 0 ? 1e6 : order.indexOf(a)) - (order.indexOf(b) < 0 ? 1e6 : order.indexOf(b)) || B.get(b).length - B.get(a).length || alCo.compare(a, b)); return K.flatMap((k) => [{ hdr: (k || 'No genre') + '  ·  ' + B.get(k).length.toLocaleString('en-US') }, ...B.get(k)]); };
    function rnLoad(q) { rnQ = q; if (rlib === false) return rnLoadOld(q);
      if (!rlib) { rnAll = null; rnL = null; rnBusy = true; rnErr = ''; rnList(); rlibLoad(() => { if (src !== 'roon') { rnBusy = false; return; } /* 형 2026-12-09: 불러오는 중 다른 칸에 갔다 오면 'Loading…'에서 영영 멈추던 것 → 다음에 다시 받게 */ if (q !== rnQ) return; if (rlib === false) return rnLoadOld(q); if (!rlib) { rnBusy = false; rnErr = rlibErr; rnList(); return; } rnLoad(q); }); return; }
      const k = q.toLowerCase(); let V = rlib.filter((x) => rlibIn(x, alG) && (!k || (x.title + ' ' + x.artist).toLowerCase().includes(k)));
      if (alS === 'played') { const PL = plGet(); V.sort((a, b) => window.apPlayedRank(a, PL) - window.apPlayedRank(b, PL) || rlibHs(a, b) || alCmp(a, b)); } else V = alS === 'recent' || alS === 'genre' ? V.sort((a, b) => rlibHs(a, b) || alCmp(a, b)) : V.sort(alCmp);
      let M = V.map((x) => ({ title: x.title, artist: x.artist, img: x.img, u: '/rl/library/favorites/play', b: rlibB(x), gk: alGk(x) }));
      if (alS === 'genre' && !q) M = alGrp(M, rlibGenres().map(([v]) => v).filter((v) => !v.includes('|')));
      rnBusy = false; rnErr = ''; rnEnd = true; rnRs = null;
      if (q) { rnAll = null; rnL = M.slice(0, 300); rnL.push({ hdr: 'In Roon' }); const at = rnL.length; /* 찾기: 내 라이브러리 먼저, 아래에 Roon 전체(스트리밍 카탈로그) */
        rnPost('/rl/search', { query: q }).then((d) => { if (q !== rnQ || !rnL) return; const R = (d.candidates || []).slice(0, 50).map((c) => ({ title: c.title, artist: rnName(c.subtitle), img: rnImg(c.image), u: '/rl/play', b: { query: c.via || q, rank: c.rank } })); rnL = rnL.slice(0, at).concat(R.length ? R : [{ hdr: 'No albums found.', note: 1 }]); rnList(); }).catch(() => {}); }
      else { rnAll = M; rnL = M.slice(0, 100); }
      if (!!al.querySelector('.al-gen') !== (alS === 'genre')) draw(); rnList(); } /* 장르 고르기 줄은 '장르별'일 때만 (형 2026-12-07) */
    async function rnLoadOld(q) { rnQ = q; rnAll = null; rnBusy = true; rnErr = ''; rnEnd = true; rnList();
      try { if (q) { const d = await rnPost('/rl/search', { query: q }); if (q !== rnQ) return; rnL = (d.candidates || []).slice(0, 50).map((c) => ({ title: c.title, artist: rnName(c.subtitle), img: rnImg(c.image), u: '/rl/play', b: { query: c.via || q, rank: c.rank } })); }
        else { const P = await rnFind(); if (q !== rnQ) return; if (!P.length) { rnL = null; rnErr = 'No Qobuz or TIDAL favorites in Roon.'; rnBusy = false; rnList(); return; } rnP = P[0];
          if (alS === 'recent' && P.length === 1) { const d = await rnPost('/rl/library/explore', { path: rnP, max: 100 }); if (q !== rnQ) return; if (!d.ok) throw new Error(d.error || ''); rnL = d.items.map((c, i) => rnFav(c, i, rnP)); rnEnd = d.items.length < 100; }
          else { let all = []; for (const p of P) { if (p.join('/') === FAVP.join('/')) { const d = await fetch(!DEMO ? RL + '/library/favorites' : O + '/rl/library/favorites', { cache: 'no-store' }).then((r) => r.json()); if (d && d.ok && Array.isArray(d.favorites) && d.favorites.length) { all = all.concat(d.favorites.map((f) => ({ title: f.title, artist: rnName(f.artist), img: rnImg(f.image_key), u: '/rl/library/favorites/play', b: { n: f.n, title: f.title, path: p } }))); continue; } } const d = await rnPost('/rl/library/explore', { path: p, max: 20000 }); if (d.ok) all = all.concat(d.items.map((c, i) => rnFav(c, i, p))); } if (q !== rnQ) return; rnAll = alS === 'recent' ? all : all.sort(alCmp); rnL = rnAll.slice(0, 100); rnEnd = true; } } }
      catch (e) { rnL = null; const w = await roonWhy(); rnErr = w; } rnBusy = false; rnList(); }
    const rnBody = () => rnBusy ? '<p class="al-note">' + (rlibMsg || 'Loading…') + '</p>' : rnErr ? '<p class="al-note">' + rnErr + '</p>' : !rnL ? '' : !rnL.length ? '<p class="al-note">No albums found.</p>' : '' /* 형 2026-12-07: 정렬 칸에 이미 '최근 하트' 등이 보이니 목록 위 제목 줄은 뺌 (장수는 '장르별'일 때 장르 칸 옆에). 다시 넣으려면 listen.before-nohead-1207.js 참고 */ + rnL.map((x, i) => x.hdr ? (x.note ? '<p class="al-note">' + x.hdr + '</p>' : '<h3 class="al-gr">' + x.hdr + '</h3>') : '<button class="al-row" data-rn="' + i + '"><span class="al-cv">' + (x.img ? '<img alt="" loading="lazy" src="' + esc(x.img) + '">' : '') + '</span><span class="al-tx"><b>' + esc(x.title) + '</b><i>' + esc(x.artist) + '</i></span></button>').join('');

    const srcOn = () => { let off = []; try { off = (localStorage.getItem('apSrcOff') || '').split(','); } catch (e) {} const L = SRC.filter(([k]) => !off.includes(k)); return L.length ? L : SRC; }, srcFix = () => { const L = srcOn(); if (!L.some(([k]) => k === src)) src = L[0][0]; }; /* 설정에서 끈 칸은 안 보임, 지금 칸이 꺼졌으면 남은 첫 칸으로 (형 2026-12-05) */
    addEventListener('apsrc', () => { if (al.innerHTML) draw(); if (lb.innerHTML) try { lbHead(); } catch (e) {} });
    const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    const alOpts = () => [['recent', src === 'roon' && rlib ? 'Recent hearts' : 'Recently added'], ...(src === 'local' ? [] : [['genre', 'By genre']]), ['played', 'Recently played'], ['title', 'Title A–Z'], ['artist', 'Artist A–Z']]; /* 형 2026-12-08: 최근 재생 순 추가 */ /* 형 2026-12-07: 장르별 추가 — 재생 횟수·음질 순은 Roon·Apple이 알려 주지 않아 없음 */
    const alSortH = () => '<select class="al-sort" aria-label="Sort">' + alOpts().map(([v, t]) => '<option value="' + v + '"' + (alS === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select>'; /* 라이브러리엔 최근 추가 순서가 없음 */
    const lcV = () => { const k = lcQ.toLowerCase(); let V = lc.map((x, i) => [x, i]); if (k) V = V.filter(([x]) => (x.title + ' ' + x.artist).toLowerCase().includes(k)); if (alS !== 'recent') V.sort((a, b) => alCmp(a[0], b[0])); return V; }; /* 내 파일: 찾기·정렬 (형 2026-12-05) */
    const body = () => { if (src === 'my') return window.apMy ? window.apMy.body() : ''; if (src === 'picks') return pkBody((L) => L.map((x) => alRowH(pkX(x), 'data-pk="' + x.id + '"')).join(''), () => { if (src === 'picks') draw(); }); if (src === 'apple') { if (!amSt) setTimeout(() => amLoad(amQ, amDraw), 0); const n = amNote(); return amSignH() + (n ? '<p class="al-note">' + n + '</p>' : amRows((x, i) => alRowH(x, 'data-am="' + i + '"'))); } if (src === 'roon') { if (!rnL && !rnBusy && !rnErr) setTimeout(() => rnLoad(''), 0); return rnBody(); } if (src === 'local') { if (!lc && !lcErr) { lcLoad(() => { if (src === 'local') draw(); }); return '<p class="al-note">Loading…</p>'; } if (lcErr) return '<p class="al-note">' + lcErr + '</p>'; if (!lc.length) return '<p class="al-note">No music files yet.</p>'; const V = lcV(); if (!V.length) return '<p class="al-note">No albums found.</p>'; return '' + V.slice(0, lcN).map(([x, i]) => '<button class="al-row" data-lc="' + i + '"><span class="al-cv">' + (x.img ? '<img alt="" loading="lazy" src="' + esc(x.img) + '">' : '') + '</span><span class="al-tx"><b>' + esc(x.title) + '</b><i>' + esc(x.artist) + '</i></span></button>').join(''); }
      const L = window.__demoAlbums || []; if (!L.length) return '<p class="al-note">No albums.</p>'; const cur = window.__demoCur || '';
      return L.map((x, i) => (i && L[i - 1].group === x.group ? '' : '<h3 class="al-gr">' + esc(x.group) + '</h3>') + '<button class="al-row' + (cur === x.id ? ' on' : '') + '" data-id="' + esc(x.id) + '"><span class="al-cv"><img alt="" loading="lazy" src="' + esc(x.cover) + '"></span><span class="al-tx"><b>' + esc(x.title) + '</b><i>' + esc(x.artist) + '</i></span></button>').join(''); };
    const draw = () => { const _sl = (al.querySelector('.al-src') || {}).scrollLeft || 0; draw0(); const r = al.querySelector('.al-src'), on = r && r.querySelector('.on'); if (r) { r.scrollLeft = _sl; if (on) { const a = on.offsetLeft - 4, b = on.offsetLeft + on.offsetWidth + 4 - r.clientWidth; if (r.scrollLeft > a) r.scrollLeft = a; else if (r.scrollLeft < b) r.scrollLeft = b; } } }; /* 형 12/11 '내 앨 잘림': 고른 칸이 줄 밖으로 잘리지 않게 그 칸이 보이도록 밀어 둠 */
    const draw0 = () => { srcFix(); al.innerHTML = '<div class="al-sh"><div class="al-grab"></div><div class="al-bar"><div class="al-src">' + srcOn().map(([k, n]) => '<button data-src="' + k + '"' + (k === src ? ' class="on"' : '') + ' aria-label="' + n + '">' + (SRCI[k] || '<span>' + n + '</span>') + '</button>').join('') + '</div><button type="button" class="al-vw" aria-label="View">' + alVwI() + '</button></div>' + (src === 'roon' || src === 'local' || src === 'apple' ? '<div class="al-fr"><input class="al-find" type="search" placeholder="Search" autocomplete="off" value="' + esc(src === 'roon' ? rnQ : src === 'apple' ? amQ : lcQ) + '">' + alSortH() + '<button type="button" class="al-rl" aria-label="Reload"><svg viewBox="0 0 24 24"><path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 4.5v4h-4"/></svg></button></div>' : '') /* 검색 + 정렬 한 줄 (형 2026-12-05) */ /* 형 2026-12-09 '아이폰엔 새로고침 없네': 정렬 옆 새로고침 아이콘 — 되돌리려면 이 button 과 아래 .al-rl 클릭 줄, index.html .al-rl 지우기 */ + (src === 'roon' && rlib && alS === 'genre' ? '<div class="al-fr"><select class="al-sort al-gen" aria-label="Genre"><option value="">All genres</option>' + rlibGenres().map(([v, t]) => '<option value="' + esc(v) + '"' + (v === alG ? ' selected' : '') + '>' + esc(t) + '</option>').join('') + '</select><span class="al-cnt"></span></div>' : '') /* 장르 묶음 + 장수 (형 2026-12-06: 많을 때) */ + '<div class="al-list">' + body() + '</div><button type="button" class="al-top" aria-label="Top">TOP</button></div>'; };
    const alVwI = () => src === 'my' ? (localStorage.getItem('apMyView') === 'cd' ? '<svg viewBox="0 0 24 24"><path d="M3 20h18M5 19V7h3v12M9.5 19V5h3v14M14 19l3.2-11.6 2.9.8L16.9 19"/></svg>' : '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.2"/></svg>') /* 형 12/11 '내 앨범에선 보기 단추가 의미 없음 → CD/장식장 고르기': 지금 장식장이면 CD 그림, CD면 장식장 그림 */ : alV === 'grid' ? '<svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16"/></svg>' : '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1"/></svg>'; /* 지금 목록이면 격자 그림, 격자면 목록 그림 */
    const alMore = () => { const el = al.querySelector('.al-list'); if (!el || el.scrollHeight - el.scrollTop - el.clientHeight > 900) return;
      if (src === 'local' && lc) { const V = lcV(); if (lcN < V.length) { const a = lcN; lcN += 100; el.insertAdjacentHTML('beforeend', V.slice(a, lcN).map(([x, i]) => alRowH(x, 'data-lc="' + i + '"')).join('')); } return; }
      if (src === 'roon' && !rnQ && rnAll && rnL && rnL.length < rnAll.length) { const a = rnL.length, add = rnAll.slice(a, a + 100); rnL = rnL.concat(add); el.insertAdjacentHTML('beforeend', add.map((x, i) => alRowH(x, 'data-rn="' + (a + i) + '"')).join('')); return; }
      if (src === 'roon' && !rnQ && rnL && !rnEnd && !rnMB && !rnBusy) { rnMB = true; const a = rnL.length; el.insertAdjacentHTML('beforeend', '<p class="al-note al-more">Loading…</p>');
        rnPost('/rl/library/explore', { path: rnP || FAVP, max: a + 100 }).then((d) => { if (rnQ || !rnL || rnL.length !== a || !d || !d.ok) return; const add = d.items.slice(a).map((c, i) => rnFav(c, a + i, rnP)); rnL = rnL.concat(add); rnEnd = d.items.length < a + 100 || !add.length; const e2 = al.querySelector('.al-list'); if (e2 && src === 'roon') e2.insertAdjacentHTML('beforeend', add.map((x, i) => alRowH(x, 'data-rn="' + (a + i) + '"')).join('')); }).catch(() => {}).finally(() => { rnMB = false; al.querySelectorAll('.al-more').forEach((n) => n.remove()); }); } }; /* 처음 100장, 끝에 가까워지면 100장 더 (Roon은 앞에서부터 다시 받아 뒤만 붙임) */
    al.addEventListener('scroll', (e) => { const el = e.target; if (!el.classList || !el.classList.contains('al-list')) return; const t = al.querySelector('.al-top'); if (t) t.classList.toggle('on', el.scrollTop > 500); alMore(); }, true); /* 내려가면 TOP 단추 */
    /* 아이폰: 앨범 창을 아래로 쓸어내려 닫기 (형 2026-12-07 '쓸어내리는 건 안 먹고'). 목록이 맨 위일 때·윗부분에서만 */
    const swipeClose = (al) => { let sy = null, dy = 0, sh = null; /* TV·RADIO 창도 같이 (형 2026-12-08 '쓸어내리기 닫기는 안됨') */
      al.addEventListener('touchstart', (e) => { sh = al.querySelector('.al-sh'); sy = null; dy = 0; if (!sh || e.touches.length !== 1 || e.target.closest('input,select,textarea,.my-card,.my-row,.al-src')) return; /* 형 12/11 '메모 고치려니 창이 같이 끌려 닫힘': 메모 카드·선반 줄에선 창 끌기 안 함 */ const r = sh.getBoundingClientRect(); if (r.left > 2 || r.bottom < innerHeight - 2) return; /* 아래에서 올라온 창일 때만 */ const li = e.target.closest('.al-list'); if (li && li.scrollTop > 0) return; sy = e.touches[0].clientY; }, { passive: true });
      al.addEventListener('touchmove', (e) => { if (sy == null || !sh) return; dy = e.touches[0].clientY - sy; if (dy <= 0) { sh.style.transform = ''; if (dy < -8) sy = null; return; } e.preventDefault(); sh.style.transition = 'none'; sh.style.transform = 'translateY(' + dy + 'px)'; }, { passive: false });
      al.addEventListener('touchend', () => { if (sy == null || !sh) return; const s2 = sh; sy = null; s2.style.transition = 'transform .2s ease'; if (dy > 90) { s2.style.transform = 'translateY(100%)'; setTimeout(() => { al.classList.remove('open'); s2.style.transform = ''; s2.style.transition = ''; }, 200); } else { s2.style.transform = ''; setTimeout(() => { s2.style.transition = ''; }, 220); } dy = 0; }); }; swipeClose(al);
    al.addEventListener('change', (e) => { if (e.target.classList.contains('al-gen')) { alG = e.target.value; const el = al.querySelector('.al-list'); if (el) el.scrollTop = 0; rnLoad(rnQ); return; } if (!e.target.classList.contains('al-sort')) return; alS = e.target.value; try { localStorage.setItem('apAlSort', alS); } catch (x) {} const el = al.querySelector('.al-list'); if (el) el.scrollTop = 0; if (alS !== 'genre') alG = ''; if (src === 'local') { lcN = 100; if (el) el.innerHTML = body(); } else if (src === 'apple') { amSort(); draw(); } else rnLoad(rnQ); });
    al.addEventListener('input', (e) => { if (!e.target.classList.contains('al-find')) return; clearTimeout(rnT); const v = e.target.value.trim(); if (src === 'apple') { rnT = setTimeout(() => amLoad(v, amDraw), 450); return; } if (src === 'local') { rnT = setTimeout(() => { lcQ = v; lcN = 100; const el = al.querySelector('.al-list'); if (el) el.innerHTML = body(); }, 250); return; } rnT = setTimeout(() => rnLoad(v), 450); });
    /* 데스크탑 라이브러리 (형 2026-12-04): 오른쪽 판 대신 감상실 위를 덮는 큰 창 — 한 줄 머리(출처·장르·찾기·장수·정렬·닫기) + 표지 격자(한 줄 8장쯤). 아이폰은 판 그대로 */
    addEventListener('aproonup', () => { if (src === 'roon' && rnErr) rnLoad(rnQ); const r = lb.querySelector('.lb-rl'); if (r && lb.classList.contains('open') && lbSrc() === 'roon' && (fvErr || rlibErr)) r.click(); });   /* Roon 연결되면 실패했던 목록 다시 받기 (형 2026-12-08) */
    addEventListener('aprlib', () => { if (src === 'roon' && rnBusy) rnList(); if (lb.classList.contains('open') && lbSrc() === 'roon') { if (rlib) fvErr = ''; else if (rlibErr) fvErr = rlibErr; lbHead(); } }); /* 라이브러리 정리 중 안내·끝나면 다시 그림 */
    const lb = document.createElement('div'); lb.id = 'al-lib'; lb.className = 'al-lib'; document.body.appendChild(lb); /* Apple Music 칸 (형 2026-12-07): 로그인 전 = 로그인 단추 + 찾기, 로그인 후 = 내 보관함 + 찾기. 고르면 ?am=1 로 그 앨범을 기기에 올림 */
    let amL = null, amSt = '', amQ = '', amMsg = '', amT = 0, amShow = false;
    const amLoad = (q, done) => { const W = window.apAM; if (!W) return; amQ = q; amSt = 'busy'; amMsg = ''; if (!q) { amShow = false; if (!amL) try { const c = JSON.parse(localStorage.getItem('apAmLib') || 'null'); if (c && c.length) { amL = c; amSort(); } } catch (e) {} amShow = !!(amL && amL.length); } /* 형 2026-12-09 '매번 불러오는 중': 지난번 보관함 목록을 먼저 보여 주고 뒤에서 새로 받음 */ ((n) => { const go = () => (q ? W.search(q) : W.load().then(() => (W.recent ? W.recent().catch(() => null) : null)).then(() => W.library())); const t = (k) => go().catch((e) => { if (k <= 0 || q !== amQ) throw e; return new Promise((r) => setTimeout(r, 1200)).then(() => t(k - 1)); }); return t(n); })(3) /* 형 2026-12-09 '로딩 버벅, 새로고침하면 뜸': 한 번 실패로 바로 오류 내지 않고 3번까지 다시 시도 */.then((L) => { if (q === amQ) { amL = L; amSt = 'ok'; amShow = false; amSort(); if (!q) try { if (L && L.length) localStorage.setItem('apAmLib', JSON.stringify(L)); else localStorage.removeItem('apAmLib'); } catch (e) {} } }).catch(() => { if (q === amQ && !q && amShow) { amSt = 'ok'; amShow = false; return; } /* 새로 받기 실패해도 지난 목록이 있으면 그대로 */ if (q === amQ) { amL = null; amSt = 'err'; amMsg = 'Apple Music is not available right now.'; } }).finally(() => { if (q === amQ && done) done(); }); };
    /* Apple Music 정렬 (형 2026-12-07): 최근 추가(보관함에 넣은 날) · 장르별 · 제목 · 연주자. 찾기 결과는 Apple 순서 그대로 */
    const amSort = () => { if (!amL || amQ) return; const L = amL.map((x, i) => [x, i]); if (alS === 'played') { const PL = [...((window.apAM && window.apAM.recentL) || []), ...plGet()]; L.sort((a, b) => window.apPlayedRank(a[0], PL) - window.apPlayedRank(b[0], PL) || String(b[0].added || '').localeCompare(String(a[0].added || '')) || a[1] - b[1]); } else if (alS === 'title' || alS === 'artist') L.sort((a, b) => alCmp(a[0], b[0]));   /* 최근 재생: Apple 기록(없으면 이 기기 기록) */ else L.sort((a, b) => String(b[0].added || '').localeCompare(String(a[0].added || '')) || a[1] - b[1]); amL = L.map(([x]) => x); if (alS === 'genre') { const B = {}; amL.forEach((x) => { B[x.g || ''] = (B[x.g || ''] || 0) + 1; }); amL.sort((a, b) => (!a.g) - (!b.g) || B[b.g || ''] - B[a.g || ''] || alCo.compare(a.g || '', b.g || '')); } };
    /* 명반 (형 2026-12-11 '시대별 명반'): picks.json = { pop: [{era, al:[{id,t,a,y,img}]}], cls: … } — 명반/클래식(녹음 연도) 두 갈래 + 시대 칸, 고르면 Apple Music 앨범으로 올림(amPut).
       목록 만들기: tools/era/build_picks.py (후보 checked.json·classical_checked.json → Apple Music에서 이름·표지) */
    const DKG = ['Symphonies', 'Orchestral', 'Concertos', 'Chamber', 'Solo', 'Vocal']; /* Discovery 장르 칸 */
    let pk = null, pkK = 'pop', pkE = ''; try { const v = JSON.parse(localStorage.getItem('apPk') || '{}'); if (v.k === 'cls' || v.k === 'disc') pkK = v.k; pkE = v.e || ''; } catch (e) {}
    const pkLoad = (cb) => { fetch('picks.json?v=2') /* 형 2026-12-11 원래 연도 */.then((r) => r.json()).then((d) => { pk = d; }).catch(() => { pk = { pop: [], cls: [] }; }).then(cb); };
    const pkCur = () => { const E = (pk && pk[pkK]) || []; return E.find((x) => x.era === pkE) || E[0]; };
    const pkHead = () => '<div class="pk-hd"><div class="pk-k">' + [['pop', 'Popular'] /* 형 2026-12-11 이름 */, ['cls', 'Classical'], ['disc', 'Classical Discovery'] /* 형 2026-12-11: 장르 오해 없게 */].map(([k, n]) => '<button type="button" data-pkk="' + k + '"' + (k === pkK ? ' class="on"' : '') + '>' + n + '</button>').join('') + '</div><div class="pk-e">' + '' /* 형 2026-12-11: Discovery 장르 단추 없앰 — 교향곡부터 장르마다 4장씩 한 목록. 되살리려면 backups/listen.before-dk4-1211.js */ + ((pkK !== 'disc' && pk && pk[pkK]) || []).map((x) => '<button type="button" data-pke="' + x.era + '"' + (x === pkCur() ? ' class="on"' : '') + '>' + x.era + '</button>').join('') + '</div></div>';
    const pkX = (x) => ({ title: x.t, artist: x.a + (x.y ? ' · ' + x.y : ''), img: x.img });
    const pkBody = (H, after) => { if (!pk) { pkLoad(after); return '<p class="al-note">Loading…</p>'; } if (pkK === 'disc') return pkHead() + dkBody(after); const c = pkCur(); return pkHead() + (c ? H(c.al) : ''); };
    const pkTap = (e, redraw) => { const pb = e.target.closest('[data-pkk],[data-pke]'); if (pb) { if (pb.dataset.pkk) { pkK = pb.dataset.pkk; pkE = ''; } else pkE = pb.dataset.pke; try { localStorage.setItem('apPk', JSON.stringify({ k: pkK, e: pkE })); } catch (x) {} redraw(); setTimeout(() => document.querySelectorAll('.pk-e .on').forEach((b) => { const r = b.parentNode; r.scrollLeft = b.offsetLeft - (r.clientWidth - b.offsetWidth) / 2; }), 0); return true; } return false; };   /* 고른 시대 칸이 가운데 보이게 */
    /* Discovery (형 2026-12-11 '비장의 무기'): Music Atlas 디스커버리(형이 PDF에 점 찍은 음반) → Apple Music 같은 녹음 + Claude 해설 5개 언어.
       disc.json = [{id,c,w,p,y,l,g,img}], disc-n-<lang>.json = {id: 해설}. 만들기: tools/disc/ (search.py → note.py batch/fetch → build.py)
       열 때마다 무작위 12장, 섞기 단추·장르 칸. 표지·제목 누르면 재생(data-pk → amPut), 해설 누르면 펼침. */
    /* 형 2026-12-11: 한 주에 20장씩 로테이션 — 모두에게 같은 20장, 월요일(한국 시간)마다 바뀜. 순서는 고정 씨앗으로 섞고 장르를 번갈아 놓아 한 주에 고루 섞이게. 686장이면 약 35주에 한 바퀴. */
    let dk = null, dkN = {}, dkW = null, dkG = 'Symphonies'; try { dkG = localStorage.getItem('apDkG') || 'Symphonies'; } catch (e) {}
    const dkLang = () => { const l = window.__apLang ? window.__apLang() : 'en'; return ['ko', 'ja', 'zh', 'es'].includes(l) ? l : 'en'; };
    const dkLoad = (cb) => { const l = dkLang(); Promise.all([dk ? dk : fetch('disc.json?v=2').then((r) => r.json()).catch(() => []), dkN[l] ? dkN[l] : fetch('disc-n-' + l + '.json?v=2').then((r) => r.json()).catch(() => ({}))]).then(([a, n]) => { dk = a; dkN[l] = n; cb(); }); };
    const DKW = 4, /* 형 2026-12-11 '장르당 12개는 많다': 장르마다 4장 × 6장르 = 한 주 24장 */ DK0 = Date.UTC(2026, 11, 6, 15); /* 형 2026-12-11: 장르별 5장씩(6장르 = 한 주 30장), 장르마다 따로 한 바퀴. 2026-12-07 월요일 0시(KST) = 1주차 */
    const dkWeek = () => { if (dkW) return dkW; let t = 20261211; const rnd = () => { t = (t + 0x6D2B79F5) | 0; let x = Math.imul(t ^ (t >>> 15), 1 | t); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
    /* 형 12/11 '디스커버리는 힘들게 고른 것 — 비슷한 앨범 마구 틀면 희석': 디스커버리에서 고른 음반이 끝나면 이번 주 목록의 다음 음반으로만 (끝나면 처음으로). 다른 데서 고르면 지움 */
    window.__dkMark = (pr) => { try { if (pr && pr.classList.contains('dk-pl')) { const L = (dk || []).map((x) => String(x.id)); let t = 1211; for (let i = L.length - 1; i > 0; i--) { t = (t * 1103515245 + 12345) & 0x7fffffff; const j = t % (i + 1); [L[i], L[j]] = [L[j], L[i]]; } localStorage.setItem('apDkLoop', JSON.stringify(L)); /* 형 12/11 '이번 주 말고 처음 한 대로': 디스커버리 전체를 정해진 순서로 — 고른 음반 다음부터 이어 돌기 */ } else localStorage.removeItem('apDkLoop'); } catch (x) {} };
      const n = Math.max(0, Math.floor((Date.now() - DK0) / 6048e5)), st = new Date(DK0 + n * 6048e5 + 9 * 36e5);
      const S = DKG.map((g) => { const L = dk.filter((x) => x.g === g).sort((a, b) => (a.id < b.id ? -1 : 1)); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } const k = n % Math.max(1, Math.ceil(L.length / DKW)); return { g, L: L.slice(k * DKW, k * DKW + DKW) }; });
      dkW = { S, from: st }; return dkW; };
    const dkDate = (d) => { try { return new Intl.DateTimeFormat(dkLang() === 'en' ? 'en-US' : dkLang(), { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(d); } catch (e) { return ''; } };
    const dkBody = (after) => { if (!dk || !dkN[dkLang()]) { dkLoad(after); return '<p class="al-note">Loading…</p>'; } const W = dkWeek(), n = dkN[dkLang()], to = new Date(+W.from + 6 * 864e5);
      return '<div class="dk-hd"><p class="dk-in">' + 'Beyond the familiar — recordings our editor has gathered over many years.' /* 형 2026-12-11 고른 문구 */ + '</p><p class="dk-wk"><span>' + 'This week' + '</span> · ' + dkDate(W.from) + ' – ' + dkDate(to) + '</p><p class="dk-up">' + 'Updated every Monday' + '</p></div>' /* 형 12/12: 고정 안내 대신 음반을 누를 때 안내 (pkGo) */ + '<div class="dk-list">'
        + W.S.map((G) => '<h3 class="al-gr dk-gr">' + G.g + '</h3>' + G.L.map((x) => '<div class="dk-it"><button type="button" class="dk-pl" data-pk="' + x.id + '"><span class="dk-cv">' + (x.img ? '<img alt="" loading="lazy" src="' + esc(x.img) + '">' : '') + '</span><span class="dk-tx"><b>' + esc(x.c) + '</b><em>' + esc(x.w) + '</em><i>' + esc(x.p) + (x.y ? ' · ' + x.y : '') + '</i></span></button>' + (n[x.id] ? '<p class="dk-n" data-dkn>' + esc(n[x.id]) + '</p>' : '') + '</div>').join('')).join('') + '</div>'; };
    const dkTap = (e, redraw) => { const t = e.target.closest('[data-dkn]'); if (t) { t.classList.toggle('open'); return true; } const g = e.target.closest('[data-dkg]'); if (g) { dkG = g.dataset.dkg; try { localStorage.setItem('apDkG', dkG); } catch (x) {} redraw(); return true; } return false; };
    window.addEventListener('aplang', () => { if (src === 'picks' && pkK === 'disc' && al.classList.contains('open')) draw(); });
    const amRows = (H) => { let out = '', g = null; (amL || []).forEach((x, i) => { if (alS === 'genre' && !amQ && (x.g || '') !== g) { g = x.g || ''; out += '<h3 class="al-gr">' + esc(g || 'No genre') + '</h3>'; } out += H(x, i); }); return out; };
    const amNote = () => amSt === 'err' ? amMsg : amSt !== 'ok' && !(amShow && !amQ) ? 'Loading…' : amL && !amL.length ? (amQ ? 'No albums found.' : 'Your library is empty.') : '';
    const amSignH = () => window.apAM && (window.apAM.on || amShow) ? '' /* 지난 목록을 보여 주는 동안엔 로그인 칸 깜빡임 없게 */ : '<div class="am-in"><p>Sign in to play full albums.</p><button type="button" class="al-amin">Sign in to Apple Music</button></div>';
    const amDraw = () => { const el = al.querySelector('.al-list'); if (el && src === 'apple' && al.classList.contains('open')) el.innerHTML = body(); if (lb.classList.contains('open') && lbSrc() === 'apple') lbBody(); };
    const amIn = () => { const W = window.apAM; if (!W) return; W.signIn().then(() => { amSt = ''; amL = null; amLoad(amQ, amDraw); amDraw(); if (src === 'picks' && al.classList.contains('open')) draw(); if (lb.classList.contains('open') && lbSrc() === 'picks') lbBody(); /* Discovery 안내 지우기 */ }).catch(() => {}); };
    const amPut = (id) => { try { sessionStorage.setItem('apPick', String(Date.now())); localStorage.setItem('apLast', 'apple'); const u = new URL(location.href); ['demo', 'now', 'rp'].forEach((k) => u.searchParams.delete(k)); u.searchParams.set('am', '1'); u.searchParams.set('id', 'am-' + id); u.searchParams.set('deck', deck); history.replaceState(null, '', u); } catch (e) {} setTimeout(() => location.reload(), 120); };
    let lc = null, lcErr = ''; const lcGen = (g) => String(g || '').replace(/^[\d_]+\.\s*/, '').trim(); /* 장르 '24_7. Ancient&Baroque' → 'Ancient&Baroque' */
    const lcLoad = (then) => { if (lc) return then && then(); ABL().then((b) => fetch(b + '/api/albums?local=1', { cache: 'no-store' })).then((r) => r.json()).then((d) => { lc = ((d && d.albums) || []).filter((a) => a.src === 'file').sort((x, y) => (y.added || 0) - (x.added || 0)).map((a) => ({ title: a.title || '', artist: a.artist || '', img: abL(a.cover || ''), id: a.id, g: a.gg ? [[a.gg, a.gs || '']] : lcGen(a.genre) ? [[lcGen(a.genre), '']] : [], /* 앱이 정리한 장르·세부 (형 2026-12-04) */ fmt: a.format || '' })); lcErr = ''; }).catch(() => { lcErr = 'Could not read music files.'; }).finally(() => then && then()); }; /* Local 칸 (형 2026-12-04): 이 기기가 읽은 음악 파일(NAS 폴더) */
    const lcPut = (id) => { try { sessionStorage.setItem('apPick', String(Date.now())); } catch (e) {} const u = new URL(location.href); ['demo', 'now', 'rp', 'am'].forEach((k) => u.searchParams.delete(k)); u.searchParams.set('id', id); u.searchParams.set('deck', deck); location.replace(u); }; /* 고르면 기기에 올리기만 — 재생은 바늘·버튼 */
    let lbV = 'grid'; try { lbV = ['grid', 'covers', 'list'].includes(localStorage.getItem('apLbView')) ? localStorage.getItem('apLbView') : 'grid'; } catch (e) {} lb.dataset.v = lbV; /* 보기: Grid · Covers · List (형 2026-12-04) */
    let fv = null, fvErr = '', lbG = '', lbQ = '', lbN = 0, lbRs = null, lbRT = 0, lbL = [];
    const lbSrc = () => (src === 'local' ? 'local' : src);
    const lbData = () => { if (lbSrc() === 'demo') return (window.__demoAlbums || []).map((x) => ({ title: x.title, artist: x.artist, img: x.cover, demo: x.id, g: x.group || '' }));
      if (lbSrc() === 'local') return lc || [];
      if (lbSrc() !== 'roon') return []; if (rlib) return rlib.map((x) => ({ title: x.title, artist: x.artist, img: x.img.replace('s=160', 's=320'), n: x.n, path: x.path, h: x.h, g: x.g })); if (!fv) return []; return fv.map((f) => ({ title: f.title, artist: rnName(f.artist), img: rnImg(f.image_key).replace('s=160', 's=320'), n: f.n, g: (f.genres || []).map((x) => x.split('|')) })); };
    const lbGenres = () => { const c = {}; if (lbSrc() === 'local' && lc) lc.forEach((x) => x.g.forEach(([g, sub]) => { c[g] = (c[g] || 0) + 1; if (sub) c[g + '|' + sub] = (c[g + '|' + sub] || 0) + 1; })); if (lbSrc() === 'roon' && rlib) return rlibGenres(); if (lbSrc() === 'roon' && fv) fv.forEach((f) => { const seen = {}; (f.genres || []).forEach((x) => { const [g, sub] = x.split('|'); if (!seen[g]) { seen[g] = 1; c[g] = (c[g] || 0) + 1; } if (sub && !seen[x]) { seen[x] = 1; c[x] = (c[x] || 0) + 1; } }); });
      return Object.keys(c).filter((k) => !k.includes('|')).sort((x, y) => c[y] - c[x]).flatMap((g) => [[g, g + '  ' + c[g]], ...Object.keys(c).filter((k) => k.startsWith(g + '|')).sort((x, y) => c[y] - c[x]).map((k) => [k, ' ' + k.split('|')[1] + '  ' + c[k]])]); };
    const lbFilter = () => { let L = lbData(); const q = lbQ.toLowerCase();
      if (lbG === '-') L = L.filter((x) => Array.isArray(x.g) && !x.g.length); /* 장르 없음: Roon이 정보를 못 찾은 판·라이브러리에 없는 하트 (형 2026-12-06) */ else if (lbG) L = L.filter((x) => Array.isArray(x.g) && x.g.some(([g, sub]) => (lbG.includes('|') ? g + '|' + sub === lbG : g === lbG)));
      if (q) L = L.filter((x) => (x.title + ' ' + x.artist).toLowerCase().includes(q));
      if (alS === 'played') { const PL = plGet(); L = L.map((x, i) => [x, i]).sort((a, b) => window.apPlayedRank(a[0], PL) - window.apPlayedRank(b[0], PL) || (lbSrc() === 'roon' && rlib ? rlibHs(a[0], b[0]) : 0) || a[1] - b[1]).map(([x]) => x); } else if ((alS === 'recent' || alS === 'genre') && lbSrc() === 'roon' && rlib) L = [...L].sort((x, y) => rlibHs(x, y) || alCo.compare(x.title, y.title)); else if (alS === 'title') L = [...L].sort((x, y) => x.title.localeCompare(y.title)); else if (alS === 'artist') L = [...L].sort((x, y) => x.artist.localeCompare(y.artist));
      if (alS === 'genre' && !q && lbSrc() !== 'demo') { const G = lbG && !lbG.includes('|') && lbG !== '-' ? lbG : ''; L = alGrp(L.map((x) => { const g = Array.isArray(x.g) ? x.g : []; const h = G ? g.find(([a]) => a === G) : g[0]; return Object.assign({}, x, { gk: h ? (G && h[1] ? h[1] : h[0]) : '' }); }), lbGenres().map(([v]) => v).filter((v) => !v.includes('|'))); } /* 장르별 (형 2026-12-07) */ return L; };
    const lbCard = (x, i, k) => '<button class="lb-al" data-' + k + '="' + i + '"><span class="lb-cv">' + (x.img ? '<img alt="" loading="lazy" src="' + esc(x.img) + '">' : '') + '</span><b>' + esc(x.title) + '</b><i>' + esc(x.artist) + '</i></button>';
    const lbMore = () => { const g = lb.querySelector('.lb-grid'); if (!g) return; const end = Math.min(lbL.length, lbN + 160); g.insertAdjacentHTML('beforeend', lbL.slice(lbN, end).map((x, i) => x.hdr ? '<h3 class="lb-h lb-gh">' + esc(x.hdr) + '</h3>' : lbCard(x, lbN + i, 'li')).join('')); lbN = end; };
    const lbBody = () => { const b = lb.querySelector('.lb-body'); if (!b) return; if (lbSrc() === 'my') { const c = lb.querySelector('.lb-n'); if (c) c.textContent = ''; b.innerHTML = window.apMy ? window.apMy.body() : ''; return; } if (lbSrc() === 'picks') { const c = lb.querySelector('.lb-n'); if (c) c.textContent = ''; b.innerHTML = pkBody((L) => '<div class="lb-grid">' + L.map((x) => lbCard(pkX(x), x.id, 'pk')).join('') + '</div>', () => { if (lbSrc() === 'picks') lbBody(); }); return; } if (lbSrc() === 'apple') { if (!amSt || (amQ !== lbQ && amSt !== 'busy')) amLoad(lbQ, amDraw); const n = amNote(), c = lb.querySelector('.lb-n'); b.innerHTML = amSignH() + (n ? '<p class="lb-note">' + n + '</p>' : amL && amL.length ? '<div class="lb-grid">' + amRows((x, i) => lbCard(x, i, 'am')) + '</div>' : ''); if (c) c.textContent = amL && amL.length ? amL.length + ' albums' : ''; return; } /* Apple Music 칸 */ lbL = lbFilter(); lbN = 0;
      const note = lbSrc() === 'apple' ? APL : lbSrc() === 'local' ? (lcErr || (!lc ? 'Loading…' : !lc.length ? 'No music files yet.' : !lbL.length && !lbQ ? 'No albums.' : '')) : fvErr && lbSrc() === 'roon' ? fvErr : lbSrc() === 'roon' && !fv && !rlib ? (rlibMsg || 'Loading…') : !lbL.length && !lbQ ? 'No albums.' : '';
      b.innerHTML = (note ? '<p class="lb-note">' + note + '</p>' : '<div class="lb-grid"></div>') + (lbQ && lbSrc() === 'roon' ? '<h3 class="lb-h">In Roon</h3><div class="lb-rs">' + (lbRs ? lbRs.map((x, i) => lbCard(x, i, 'ri')).join('') || '<p class="lb-note">No albums found.</p>' : '<p class="lb-note">Searching…</p>') + '</div>' : '');
      if (!note && !lbL.length) b.querySelector('.lb-grid').outerHTML = '<p class="lb-note">' + (rlib ? 'No matches in your library.' : 'No matches in favorites.') + '</p>'; else lbMore();
      const c = lb.querySelector('.lb-n'); if (c) { const L = lbL.filter((x) => !x.hdr), H = lbSrc() === 'roon' && rlib ? L.filter((x) => x.h >= 0).length : -1; c.textContent = L.length.toLocaleString('en-US') + ' albums' + (H >= 0 ? ' · ♥ ' + H.toLocaleString('en-US') : ''); } }; /* Roon 칸: 전체와 하트를 같이 (형 2026-12-08 '둘 다 보여 줘' — 5,705는 라이브러리 전체, 하트는 3,847) */
    const lbHead = () => { srcFix(); lb.innerHTML = '<div class="lb-top"><div class="lb-src">' + srcOn().map(([k, n]) => '<button data-src="' + k + '"' + (k === src ? ' class="on"' : '') + ' aria-label="' + n + '">' + (SRCI[k] || '<span>' + n + '</span>') + '</button>').join('') + '</div>'
      + (lbSrc() !== 'demo' && lbSrc() !== 'apple' && lbSrc() !== 'picks' && lbSrc() !== 'disc' && lbSrc() !== 'my' ? '<select class="lb-sel lb-g" aria-label="Genre"><option value="">All genres</option>' + lbGenres().map(([v, t]) => '<option value="' + esc(v) + '"' + (v === lbG ? ' selected' : '') + '>' + esc(t) + '</option>').join('') + '</select>' : '')
      + (lbSrc() === 'picks' || lbSrc() === 'disc' || lbSrc() === 'my' ? '' : '<input class="lb-find" type="search" placeholder="' + 'Search' /* 형 2026-12-06: 그냥 '검색' */ + '" autocomplete="off" value="' + esc(lbQ) + '">') + (lbSrc() === 'demo' || lbSrc() === 'picks' || lbSrc() === 'disc' || lbSrc() === 'my' ? '' : '<select class="lb-sel lb-s" aria-label="Sort">' + alOpts().map(([v, t]) => '<option value="' + v + '"' + (alS === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select>') /* 정렬은 찾기 바로 옆 (형 2026-12-07) */ + '<span class="lb-n"></span><button class="lb-rl" type="button">Reload</button><div class="lb-src lb-vw">' + [['grid', 'Grid'], ['covers', 'Covers'], ['list', 'List']].map(([k, n]) => '<button data-vw="' + k + '"' + (k === lbV ? ' class="on"' : '') + '>' + n + '</button>').join('') + '</div>'
      + '<button class="lb-x" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><div class="lb-body"></div>'; lbBody(); };
    const lbLoad = () => { if (lbSrc() === 'local') { if (!lc) lcLoad(() => { if (lb.classList.contains('open')) lbHead(); }); return; } if (lbSrc() !== 'roon' || fv || rlib) return; if (rlib === null) { rlibLoad(() => { if (rlib === false) lbLoad(); else { fvErr = rlib ? '' : rlibErr; if (lb.classList.contains('open')) lbHead(); } }); return; } fetch(RL + '/library/favorites?refresh=1', { cache: 'no-store' }).then((r) => r.json()).then((d) => { if (!d || !d.ok || !Array.isArray(d.favorites)) throw 0; fv = d.favorites; fvErr = '';
      if (d.building) setTimeout(() => fetch(RL + '/library/favorites', { cache: 'no-store' }).then((r) => r.json()).then((d2) => { if (d2 && d2.ok && Array.isArray(d2.favorites) && !d2.building) { fv = d2.favorites; if (lb.classList.contains('open') && lb.scrollTop < 60 && !lbQ) lbHead(); } }).catch(() => {}), 35000); /* 새 하트 반영: 저장본을 먼저 보이고 뒤에서 새로 받음 */ }).catch(async () => { fvErr = await roonWhy(); }).finally(() => { if (lb.classList.contains('open')) lbHead(); }); };
    const lbSearch = () => { clearTimeout(lbRT); lbRs = null; if (!lbQ || lbSrc() !== 'roon') return; const q = lbQ; lbRT = setTimeout(() => rnPost('/rl/search', { query: q }).then((d) => { if (q !== lbQ) return; lbRs = (d.candidates || []).slice(0, 48).map((c) => ({ title: c.title, artist: rnName(c.subtitle), img: rnImg(c.image).replace('s=160', 's=320'), q: c.via || q, rank: c.rank })); lbBody(); }).catch(() => { lbRs = []; lbBody(); }), 500); };
    const rpPut = (u, b, x) => { try { sessionStorage.setItem('apPick', String(Date.now())); localStorage.setItem('apLast', 'roon'); } catch (e) {} try { localStorage.setItem('apRoonPend', JSON.stringify({ u, b, title: x.title, artist: x.artist || '', cover: String(x.img || '').replace(/s=\d+/, 's=600') })); } catch (e) {} const url = new URL(location.href); url.searchParams.delete('demo'); url.searchParams.delete('am'); url.searchParams.delete('now'); url.searchParams.set('rp', '1'); url.searchParams.set('deck', deck); location.replace(url); }; /* 고르면 기기에 올리기만 (형 2026-12-04) */
    const myPlay = (x) => { al.classList.remove('open'); lb.classList.remove('open'); /* 내 앨범에서 재생: 담을 때 들었던 곳으로 */
      if (x.s === 'apple' && x.id) return amPut(x.id);
      if (x.s === 'demo') { try { sessionStorage.setItem('apPick', String(Date.now())); localStorage.setItem('apLast', 'demo'); localStorage.setItem('apDemoAlbum', x.id); const u = new URL(location.href); u.searchParams.set('deck', deck); u.searchParams.set('demo', '1'); ['am', 'id', 'now', 'rp'].forEach((k) => u.searchParams.delete(k)); history.replaceState(null, '', u); } catch (y) {} setTimeout(() => location.reload(), 120); return; }
      rpPut(x.u || '/rl/play', x.u ? x.b : { query: (x.title + ' ' + x.artist).trim(), rank: 0 }, { title: x.title, artist: x.artist, img: x.img }); };
    /* 형 12/12 '음반을 누르면 안내창 / 룬이 열려 있으면 그 음반 찾아서 재생 / 1순위 애플 2순위 룬': 탐험(대중음악·클래식·디스커버리) 음반 누름
       1) Apple Music 로그인돼 있으면 Apple로  2) 아니면 Roon(Connect)이 열려 있으면 Roon에서 같은 음반 찾아 올림  3) 둘 다 없으면 한 줄 안내 */
    const pkInfo = (id) => { let x = null; try { (dk || []).some((d) => d.id === id && (x = { title: d.w, artist: d.p, q: [d.c, d.w, String(d.p || '').split(/,|&/)[0]].join(' ').trim(), img: d.img })); if (!x && pk) ['pop', 'cls'].forEach((k) => (pk[k] || []).forEach((e) => (e.al || []).forEach((a) => { if (!x && a.id === id) x = { title: a.t, artist: a.a, q: (a.t + ' ' + a.a).trim(), img: a.img }; }))); } catch (e) {} return x; };
    /* 형 12/12 'Roon에 없는 곡은 애플 로그인하세요 창': 한 줄(아이폰만 보임) 대신 작은 창 — 데스크탑·아이폰 같이 */
    const dSay = (t) => { let w = document.getElementById('pkbox'); if (!w) { w = document.createElement('div'); w.id = 'pkbox'; document.body.appendChild(w); w.addEventListener('click', (e) => { if (e.target.closest('.al-amin')) { w.classList.remove('on'); amIn(); return; } if (e.target.closest('.pk-x') || e.target === w) w.classList.remove('on'); }); }
      w.innerHTML = '<div class="pk-in"><p>' + esc(window.apT ? window.apT(t) : t) + '</p><div class="pk-bt"><button type="button" class="al-amin">' + esc(window.apT ? window.apT('Sign in to Apple Music') : 'Sign in to Apple Music') + '</button><button type="button" class="pk-x al-amin">' + esc(window.apT ? window.apT('Close') : 'Close') + '</button></div></div>'; w.querySelector('.pk-x').classList.remove('al-amin'); w.classList.add('on'); };
    let pkBusy = false;
    const pkGo = async (id, el, close) => { if (pkBusy) return; pkBusy = true; el.classList.add('on');
      try { const W = window.apAM; if (W) { try { await Promise.race([W.load(), new Promise((r) => setTimeout(r, 6000))]); } catch (e) {} } /* 로그인 여부는 MusicKit을 불러와야 앎 */
        if (W && W.on) { close(); window.__dkMark(el); amPut(id); return; }
        let b = ''; try { b = window.apConnBase() || (window.apConnFind ? await window.apConnFind() : ''); if (b) { const n = await Promise.race([(window.apRealFetch || fetch)(b + '/now', { cache: 'no-store' }).then((r) => r.json()), new Promise((r) => setTimeout(() => r(null), 3000))]); if (!(n && n.ok)) b = ''; } } catch (e) { b = ''; } /* 기억한 주소만 있고 Connect·Roon이 꺼져 있으면 Roon으로 안 감 */
        const x = pkInfo(id); if (b && x) { let c = null; try { const d = await Promise.race([(window.apRealFetch || fetch)(b + '/search', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: x.q }) }).then((r) => r.json()), new Promise((r) => setTimeout(() => r(null), 8000))]); c = d && (d.candidates || [])[0]; } catch (e) {} /* Roon에 이 음반이 있는지 먼저 찾아봄 (Roon은 각자 쓰는 Qobuz·Tidal·내 파일 기준) */
          if (c) { close(); window.__dkMark(el); rpPut('/rl/play', { query: c.via || x.q, rank: c.rank || 0 }, { title: x.title, artist: x.artist, img: x.img }); return; } /* 소리는 Roon이 고른 출력(각자 DAC)으로 */
          el.classList.remove('on'); close(); dSay('Not found in Roon. Sign in to Apple Music to play this album.'); return; }
        el.classList.remove('on'); close(); dSay('Apple Music or Roon is needed to play this album.');
      } finally { pkBusy = false; } };
    const lbPlay = (u, b, el, x) => { el.classList.add('on'); lb.classList.remove('open'); setTimeout(() => rpPut(u, b, x), 120); };
    lb.addEventListener('click', (e) => { const sb = e.target.closest('[data-src]'); if (sb) { src = sb.dataset.src; try { localStorage.setItem('apAlSrc', src); } catch (x) {} lbG = ''; lbQ = ''; lbRs = null; lbLoad(); lbHead(); return; }
      if (e.target.closest('.lb-x')) { lb.classList.remove('open'); return; }
      if (dkTap(e, () => { lbBody(); const b = lb.querySelector('.lb-body'); if (b) b.scrollTop = 0; })) return;
      if (pkTap(e, () => { lbBody(); const b = lb.querySelector('.lb-body'); if (b) b.scrollTop = 0; })) return; if (lbSrc() === 'my' && window.apMy && window.apMy.tap(e, lbBody, myPlay)) return; { const pc = e.target.closest('[data-pk]'); if (pc) { pkGo(pc.dataset.pk, pc, () => lb.classList.remove('open')); return; } } /* 명반 */
      const vb = e.target.closest('[data-vw]'); if (vb) { lbV = vb.dataset.vw; lb.dataset.v = lbV; try { localStorage.setItem('apLbView', lbV); } catch (x) {} lb.querySelectorAll('[data-vw]').forEach((b) => b.classList.toggle('on', b === vb)); return; }
      if (e.target.closest('.lb-rl')) { if (lbSrc() === 'roon') { fv = null; fvErr = ''; if (rlib) { rlib = null; rlibLoad(null, 'refresh'); } } else if (lbSrc() === 'local') { lc = null; lcErr = ''; } else if (lbSrc() === 'apple') amSt = ''; lbRs = null; lbHead(); lbLoad(); lbSearch(); return; } /* Reload: 목록 새로 받기 (NAS 읽는 중이면 늘어난 만큼) */
      if (e.target.closest('.al-amin')) { amIn(); return; } { const ac = e.target.closest('[data-am]'); if (ac) { const x = amL && amL[+ac.dataset.am]; if (x) { ac.classList.add('on'); lb.classList.remove('open'); amPut(x.am); } return; } } /* Apple Music */
      const c = e.target.closest('.lb-al'); if (!c) return; if (c.dataset.ri != null) { const x = lbRs && lbRs[+c.dataset.ri]; if (x) lbPlay('/rl/play', { query: x.q, rank: x.rank }, c, x); return; }
      const x = lbL[+c.dataset.li]; if (!x) return; if (x.demo) { try { sessionStorage.setItem('apPick', String(Date.now())); localStorage.setItem('apLast', 'demo'); localStorage.setItem('apDemoAlbum', x.demo); const u = new URL(location.href); u.searchParams.set('deck', deck); u.searchParams.set('demo', '1'); u.searchParams.delete('am'); u.searchParams.delete('id'); u.searchParams.delete('now'); u.searchParams.delete('rp'); history.replaceState(null, '', u); } catch (y) {} lb.classList.remove('open'); setTimeout(() => location.reload(), 120); return; }
      if (x.id) { c.classList.add('on'); lb.classList.remove('open'); setTimeout(() => lcPut(x.id), 120); return; }
      lbPlay('/rl/library/favorites/play', x.path ? rlibB(x) : { n: x.n, title: x.title }, c, x); });
    lb.addEventListener('change', (e) => { if (e.target.classList.contains('lb-g')) { lbG = e.target.value; lbBody(); } else if (e.target.classList.contains('lb-s')) { alS = e.target.value; try { localStorage.setItem('apAlSort', alS); } catch (x) {} if (lbSrc() === 'apple') amSort(); lbBody(); } });
    lb.addEventListener('input', (e) => { if (!e.target.classList.contains('lb-find')) return; lbQ = e.target.value.trim(); if (lbSrc() === 'apple') { clearTimeout(amT); const q = lbQ; amT = setTimeout(() => amLoad(q, amDraw), 450); return; } lbSearch(); lbBody(); });
    const lbT = document.createElement('button'); lbT.type = 'button'; lbT.className = 'lb-top-btn'; lbT.setAttribute('aria-label', 'Back to top'); lbT.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 14l6-6 6 6"/></svg><span>TOP</span>'; /* 화살표 + TOP (형 2026-12-04) */ document.body.appendChild(lbT); /* 판 밖에 둠: 판(흐림 효과) 안에선 fixed가 같이 스크롤됨 */
    lbT.addEventListener('click', () => lb.scrollTo({ top: 0, behavior: 'smooth' }));
    setInterval(() => lbT.classList.toggle('on', lb.classList.contains('open') && lb.scrollTop > 600), 250); /* TOP 단추: 내려가면 보임 (형 2026-12-04) */
    lb.addEventListener('scroll', () => { if (lb.scrollTop + lb.clientHeight > lb.scrollHeight - 900 && lbN < lbL.length) lbMore(); }, true);
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && lb.classList.contains('open')) lb.classList.remove('open'); });
    /* TV 목록 창 (형 2026-12-08 'Apple / YouTube / 내 파일로 나누고 Apple 고르면 목록'): TV일 때 앨범 단추 = 영상 고르기. 앨범 창과 같은 모양. Roon은 영상이 없어 뺌 */
    const tvs = document.createElement('div'); tvs.id = 'tv-sheet'; tvs.className = 'al-sheet'; document.body.appendChild(tvs);
    let tvFirst = true, tvSrc = 'youtube', tvTop = null, tvLib = null, tvBusy = false, tvCh = null, tvChOn = -1, tvChL = null; const tvChV = {}; /* Apple 채널 (형 2026-12-08): tvCh = 채널 목록 파일, tvChOn = 지금 튼 채널, tvChL = 그 채널 영상들 */ fetch('./tv/am-channels.json?v=3').then((r) => (r.ok ? r.json() : [])).then((d) => { tvCh = (d || []).filter((c) => c.v && c.v.length); }).catch(() => { tvCh = []; }); try { const v = localStorage.getItem('apTvSrc'); if (v === 'apple' || v === 'mine') tvSrc = v; } catch (e) {} swipeClose(tvs);
    const TVSI = { apple: SRCI.apple + '<span class="tv-w"></span>' /* 형 12/11 '애플 로고 다음엔 TV': 라디오의 Music Radio처럼 */, youtube: '<svg class="si f" viewBox="0 0 24 24"><path fill-rule="evenodd" d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8zM9.6 15.6V8.4l6.2 3.6z"/></svg><span>YouTube</span>' /* 로고 (형 2026-12-08) — 흰색 한 색 */, mine: '<span>My Videos</span>' };
    const tvLoad = () => { const W = window.apAM; if (!W || tvBusy) return; tvBusy = true; Promise.all([W.topVideos().catch(() => []), W.load().then((m) => (m.isAuthorized ? W.videos() : null)).catch(() => null)]).then(([t, l]) => { tvTop = t || []; tvLib = l; }).finally(() => { tvBusy = false; if (tvs.classList.contains('open')) tvDraw(); tvLists(); }); };
    const tvLists = () => { try { buildStrip(); } catch (e) {} try { tvListFill(); } catch (e) {} }; /* 아래 줄·오른쪽 목록 = 위에서 고른 칸만 (형 2026-12-08) */
    const tvPlayFrom = (L, k) => { if (!tvO || !L || !L[k]) return; const ai = TVCH.findIndex((x) => x.amv); tvS.ch = ai; try { localStorage.setItem('alListenTvCh', ai); } catch (x) {} if (!tvS.on) { tvS.on = true; tvS.bootAt = Date.now(); tvO.power(true); tvO.setVol(tvS.vol); if (tvModel === 2 && tvS.vol < 0.05) tvSetVol(0.3); powerSnd(true); } tvS.tuneAt = Date.now(); tvO.cur = ai; tvO.amPlay(L, k); tvHud(); };
    window.__tvSrc = () => tvSrc; window.__tvVids = () => { if (tvChOn >= 0 && tvChL) return tvChL.map((x, i) => ({ x, a: 'data-tq="' + i + '"' })); if (!tvTop && !tvBusy) setTimeout(tvLoad, 0); return [...(tvLib || []).map((x, i) => ({ x, a: 'data-tl="' + i + '"' })), ...(tvTop || []).map((x, i) => ({ x, a: 'data-tt="' + i + '"' }))]; };
    window.__tvPlayV = (b) => { if (b.dataset.tq != null) { tvPlayFrom(tvChL, +b.dataset.tq); return; } tvChOn = -1; tvChL = null; const lib = b.dataset.tl != null; tvPlayFrom(lib ? tvLib : tvTop, +(lib ? b.dataset.tl : b.dataset.tt)); };
    const tvRow = (x, a) => alRowH(x, a).replace('class="al-row"', 'class="al-row' + (tvO && tvO.amCur === x.id ? ' on' : '') + '"');
    const tvBody = () => { if (tvSrc === 'youtube') return TVCH.map((c, i) => c.file || c.amv ? '' : alRowH({ title: c.name, artist: c.genre, img: c.channel ? 'tv/logo/' + c.channel + '.jpg' : '' }, 'data-tc="' + i + '"').replace('class="al-row"', 'class="al-row tv-ch tv-yt' + (tvS.on && tvS.ch === i ? ' on' : '') + '"')).join(''); /* 채널 로고 (형 2026-12-08) */
      if (tvSrc === 'mine') { const i = TVCH.findIndex((c) => c.file); return '<button class="al-row tv-ch" data-tmine="' + i + '"><span class="al-tx"><b>Choose videos</b><i>Video files on this device</i></span></button>'; }
      if (!tvTop && !tvBusy) setTimeout(tvLoad, 0); if (!tvTop) return '<p class="al-note">Loading…</p>';
      const on = window.apAM && window.apAM.on; return (on ? '' : '<div class="am-in"><p>Sign in to watch full music videos.</p><button type="button" class="tv-amin al-amin">Sign in to Apple Music</button></div>')
        + (tvCh && tvCh.length ? '<h3 class="al-gr">Channels</h3>' + tvCh.map((c, i) => alRowH({ title: c.name, artist: c.genre, img: c.img || '' }, 'data-tac="' + i + '"').replace('class="al-row"', 'class="al-row tv-ch' + (tvChOn === i ? ' on' : '') + '"')).join('') /* 채널 첫 영상 표지 (형 2026-12-08) */ : '')
        + (tvLib && tvLib.length ? '<h3 class="al-gr">Library</h3>' + tvLib.map((x, i) => tvRow(x, 'data-tl="' + i + '"')).join('') : '')
        + (tvTop.length ? '<h3 class="al-gr">Top music videos</h3>' + tvTop.map((x, i) => tvRow(x, 'data-tt="' + i + '"')).join('') : '<p class="al-note">No music videos.</p>'); };
    const tvDraw = () => { tvs.innerHTML = '<div class="al-sh"><div class="al-grab"></div><div class="al-bar"><div class="al-src">' + ['apple', 'youtube', 'mine'].map((k) => '<button data-tsrc="' + k + '"' + (k === tvSrc ? ' class="on"' : '') + '>' + TVSI[k] + '</button>').join('') + '</div></div><div class="al-list">' + tvBody() + '</div></div>'; try { window.__i18n && window.__i18n.apply(tvs); } catch (e) {} };
    tvs.addEventListener('click', (e) => { if (e.target === tvs) { tvs.classList.remove('open'); return; } const sb = e.target.closest('[data-tsrc]'); if (sb) { tvSrc = sb.dataset.tsrc; tvPicked = true; try { localStorage.setItem('apTvSrc', tvSrc); } catch (x) {} tvDraw(); tvLists(); return; }
      if (e.target.closest('.tv-amin')) { window.apAM && window.apAM.signIn().then(() => { tvLib = null; tvTop = null; tvLoad(); }).catch(() => {}); return; }
      const c = e.target.closest('[data-tc]'); if (c) { tvs.classList.remove('open'); tvTune(+c.dataset.tc); return; }
      const mi = e.target.closest('[data-tmine]'); if (mi) { tvs.classList.remove('open'); const i = +mi.dataset.tmine; if (!(tvS.on && tvS.ch === i)) tvTune(i); if (tvO) tvO.pick(); return; }
      const ac = e.target.closest('[data-tac]'); if (ac && tvO) { const i = +ac.dataset.tac, c = tvCh[i], W = window.apAM; if (!W) return; if (!W.on) { W.signIn().then(() => { tvLib = null; tvTop = null; tvLoad(); }).catch(() => {}); return; } tvs.classList.remove('open'); /* 채널 = 그 목록을 아무 데서나 시작해 차례로 (TV 켜면 방송 중인 느낌) */
        (tvChV[c.k] ? Promise.resolve(tvChV[c.k]) : W.videosByIds(c.v.map((x) => x.id)).then((L) => (tvChV[c.k] = L))).then((L) => { if (!L.length) return; tvChOn = i; tvChL = L; tvPlayFrom(L, Math.floor(Math.random() * L.length)); tvLists(); }).catch(() => {}); return; }
      const v = e.target.closest('[data-tl],[data-tt],[data-tq]'); if (v && tvO) { tvs.classList.remove('open'); window.__tvPlayV(v); return; } });
    ab.addEventListener('click', () => { if (deck === 'tv') { if (tvFirst) { tvFirst = false; if (window.apAM && window.apAM.on && tvSrc !== 'apple') { tvSrc = 'apple'; tvLists(); } } tvDraw(); tvs.classList.add('open'); return; } if (deck === 'radio' || deck === 'dab') { window.__rdSheet(); return; } });
    window.__tvSheet = (k) => { if (k) tvSrc = k; tvDraw(); tvs.classList.add('open'); };
    /* RADIO 목록 창 (형 2026-12-08 'Roon 라디오 연계'): 우리 방송 / Roon(사용자가 Roon에 추가한 방송국 = My Live Radio). Roon 방송은 Roon 존에서 나옴 */
    let rdCan = null; const RDROON = () => { try { if (localStorage.getItem('apRoonRadio') === '1') return true; } catch (e) {} return rdCan === true; }; /* Roon 칸은 Connect 0.2.5 이상(라디오 재생 명령이 있음)일 때만 — 빈 요청에 옛 Connect는 {ok:false}만, 새 것은 error 글을 줌. 억지로 켜기: localStorage apRoonRadio = '1' */
    const rdProbe = () => { if (rdCan !== null) return; rdCan = false; rnPost('/rl/library/radio/play', {}).then((r) => { rdCan = !!(r && (r.ok || r.error)); if (rdCan && rds.classList.contains('open')) rdDraw(); }).catch(() => {}); };
    const rds = document.createElement('div'); rds.id = 'rd-sheet'; rds.className = 'al-sheet'; document.body.appendChild(rds);
    let rdPlayErr = '', rdSrc = 'radio', rdRoot = '', rdL = null, rdErr = '', rdBusy = false, rdOn = '', rdOnZ = '', rdAm = null, rdAmBusy = false; swipeClose(rds); try { const v = localStorage.getItem('apRdSrc'); if (v === 'roon' || v === 'apple') rdSrc = v; } catch (e) {}
    /* Apple Music 라디오 (형 2026-12-08 '애플도 라디오 있네 → 만들어'): 실시간 방송국 목록, 이 기기에서 재생(구독자만). 틀면 우리 FM은 끔 */
    /* 라디오는 한 군데서만 (형 2026-12-08 '서로 섞여서 어디서 소리가 나는지'): 우리 FM / Apple Music / Roon 중 하나를 틀면 나머지는 멈춤 */
    const rdRoonStop = () => { if (!rdOn) return; const z = rdOnZ; rdOn = ''; rdOnZ = ''; window.__rdRoon = ''; rdPost('/control', { action: 'pause', zone: z }).catch(() => {}); }; window.__rdRoonStop = rdRoonStop; /* 우리가 Roon에 건 방송만 멈춤 */
    const rdAmLoad = () => { const W = window.apAM; if (!W || rdAmBusy) return; rdAmBusy = true; W.stations().then((l) => { rdAm = l || []; }).catch(() => { rdAm = []; }).finally(() => { rdAmBusy = false; if (rds.classList.contains('open')) rdDraw(); rdScr(); }); };
    const rdAmBody = () => { if (!rdAm) { setTimeout(rdAmLoad, 0); return '<p class="al-note">Loading…</p>'; } const on = window.apAM && window.apAM.on, cur = window.__amSt && window.__amSt.id;
      if (!on) return '<div class="am-in"><p>Sign in to listen to Apple Music radio.</p><button type="button" class="rd-amin al-amin">Sign in to Apple Music</button></div>'; /* 형 12/12 '라디오도 애플 로그인해야 채널 뜨는 걸로' */
      return (rdAm.length ? rdAm.map((x, i) => alRowH({ title: x.title, artist: x.sub, img: x.img }, 'data-ra="' + i + '"').replace('class="al-row"', 'class="al-row' + (cur === x.id ? ' on' : '') + '"')).join('') : '<p class="al-note">No stations.</p>'); };
    const rdLoad = async () => { if (rdBusy) return; rdBusy = true; rdErr = ''; try { const r = await rnPost('/rl/library/explore', { path: [], max: 60 }); if (!r || !r.ok) throw 0; const it = (r.items || []).find((x) => /live radio/i.test(x.title)); if (!it) { rdL = []; return; } rdRoot = it.title; const l = await rnPost('/rl/library/explore', { path: [rdRoot], max: 300 }); rdL = (l && l.ok ? l.items : []).map((x, i) => ({ title: x.title, artist: String(x.subtitle || ''), img: rnImg(x.image_key), n: i })); } catch (e) { rdL = null; rdErr = (await roonWhy().catch(() => '')) || 'Could not reach Roon.'; } finally { rdBusy = false; if (rds.classList.contains('open')) rdDraw(); rdScr(); } };
    /* 우리 방송국 표지 (형 2026-12-08 '우리꺼도 썸네일'): 각 방송국 공식 로고·앱 아이콘, radio/logo/ */
    const RLOGO = { 'KBS Classic FM': 'kbs', 'BR-Klassik': 'brk', 'Radio Swiss Jazz': 'rsj', 'Radio Classique': 'rcl', 'CBS Music FM': 'cbs', 'YTN Radio': 'ytn', 'Classic FM Calm': 'cfm', 'CBS Standard FM': 'cbs', 'Gugak FM': 'gug', 'Radio Swiss Classic': 'rsc', 'Jazz Radio': 'jzr', 'KEXP': 'kxp', 'Radio Swiss Pop': 'rsp' };
    let rdAmTry = false; const rdBody = () => { if (!rdAmTry && window.apAM && !window.apAM.on) { rdAmTry = true; window.apAM.load().then(() => { if (window.apAM.on && rds.classList.contains('open')) rdDraw(); }).catch(() => {}); } /* 형 12/12: 로그인돼 있어도 MusicKit을 안 불렀으면 '안 됨'으로 보여 AP Discovery가 숨던 것 */ if (rdSrc === 'apple') return rdAmBody(); if (rdSrc === 'radio' || !RDROON()) return (window.apAM && window.apAM.on ? drdRow() : '') /* 형 12/12: AP Discovery도 Apple Music 로그인 뒤에만 */ + STATIONS.map((x, i) => alRowH({ title: x.name, artist: x.f.toFixed(1) + ' · ' + x.city, img: RLOGO[x.name] ? './radio/logo/' + RLOGO[x.name] + '.jpg' : '' }, 'data-rr="' + i + '"').replace('class="al-row"', 'class="al-row' + (tuner && tuner.on && tuner.station() === x ? ' on' : '') + '"')).join('');
      if (rdErr) return '<p class="al-note">' + esc(rdErr) + '</p>'; if (!rdL) { setTimeout(rdLoad, 0); return '<p class="al-note">Loading…</p>'; } if (!rdL.length) return '<div class="am-in"><p>No radio stations in Roon yet.</p><p>In the Roon app, open Live Radio and add stations. They will appear here.</p></div>'; /* 빈 칸 안내 (형 2026-12-08 '즐겨찾기하라는 메세지') — Roon은 추가한 방송국만 알려 줌 */
      return rdNowH() + (rdPlayErr ? '<p class="al-note">' + esc(rdPlayErr) + '</p>' : '') + (rdOn ? '' : '<p class="al-note">Plays on your Roon zone.</p>') + rdL.map((x, i) => alRowH(x, 'data-rk="' + i + '"').replace('class="al-row"', 'class="al-row' + (rdOn === x.title ? ' on' : '') + '"')).join(''); }; /* 형 12/11 '룬 화면이 이러면 안 돼': 오류가 나도 목록은 그대로, 위에 한 줄만 */
    /* 형 12/11 '외부 DAC로 재생 중 안내·방송국 로고·곡목 정도는': 지금 Roon에서 나오는 방송 카드 */
    const rdNowH = () => { if (!rdOn) return ''; const x = rdL && rdL.find((t) => t.title === rdOn), n = rdN && rdN.ok && rdN.state === 'playing' ? rdN : null, ln = n ? [n.line1, n.line2].filter((v) => v && v !== rdOn).join(' · ') : '', z = rdOnZ || (n && n.zone) || '';
      return '<div class="rd-now"><p class="al-note"><span>Playing through External DAC</span>' + (z ? ' · <b>' + esc(z) + '</b>' : '') + '</p>' + alRowH({ title: rdOn, artist: ln || (x && x.artist) || '', img: (x && x.img) || (n && n.image ? rnImg(n.image) : '') }, 'data-rnow="1"').replace('class="al-row"', 'class="al-row on"') + rdCtlH(rdN) + '</div>'; };
    const rdPost = async (u, b) => { const base = window.apConnBase() || (window.apConnFind ? await window.apConnFind() : ''); if (!base) throw new Error('no connect'); return (window.apRealFetch || fetch)(base + u, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }).then((r) => r.json()); }; /* 형 12/11 'Roon 라디오 단추 하나도 안 됨': 앱(데모)에선 /rl/control·/rl/volume을 데모·Apple이 가로챔 → Connect에 직접 */
    let rdN = null; const rdFrac = () => { const vo = rdN && rdN.volume; if (!vo || vo.max == null || vo.min == null || vo.max === vo.min) return null; return Math.max(0, Math.min(1, (vo.value - vo.min) / (vo.max - vo.min))); };
    const rdNowGet = async () => { try { const b = window.apConnBase() || (window.apConnFind ? await window.apConnFind() : ''); if (!b) return null; rdN = await (window.apRealFetch || fetch)(b + '/now', { cache: 'no-store' }).then((r) => r.json()); } catch (e) { rdN = null; } if (rdOn && tuner && !tuner.on) { const f = rdFrac(); if (f != null) tuner.vol = f; } /* 라디오 밀대 = Roon 볼륨 자리 */ return rdN; };
    /* 형 12/11 '세 군데 오갈 땐 하나는 끄고 다음 것에 볼륨 맞춰야': 지금 나오는 바깥 방송(Roon·Apple)이 있으면 라디오 밀대가 그 볼륨을 움직임, 맨 아래로 내리면 그 방송 끔 */
    const rdExt = () => (rdOn ? 'roon' : window.__amSt ? 'apple' : ''); let rdVolT = 0, rdVolV = 0;
    window.__rdExtInfo = () => { const k = rdExt(); if (!k) return null; /* 형 12/11 '라디오 2 화면에도 곡이 나와야': 지금 나오는 Roon·Apple 방송 이름·곡·볼륨 */
      if (k === 'roon') { const n = rdN && rdN.ok && rdN.state === 'playing' ? rdN : null, f = rdFrac(); return { k, name: rdOn, title: n ? [n.line1, n.line2].filter(Boolean).join(' · ') : 'Roon', vol: f == null ? tuner.vol : f }; }
      let t = '', v = tuner.vol; try { const mk = window.MusicKit.getInstance(), it = mk.nowPlayingItem; if (it) t = [it.title, it.artistName].filter(Boolean).join(' · '); v = mk.volume; } catch (e) {} return { k, name: (window.__amSt && window.__amSt.title) || 'Apple Music', title: t || 'Apple Music', vol: v }; };
    setInterval(() => { if (rdOn && !rds.classList.contains('open') && document.documentElement.classList.contains('deck-radio')) rdNowGet(); }, 5000); /* 라디오 2 화면 곡 제목용 */
    window.__rdExtOn = () => !!rdExt(); window.__rdExtStop = () => { if (rdOn) rdRoonStop(); if (window.__amSt) { try { window.apAM && window.apAM.stopStation(); } catch (e) {} window.__amSt = null; } try { radioHud(); } catch (e) {} if (rds.classList.contains('open')) rdDraw(); };
    window.__rdExtVol = (v) => { const k = rdExt(); if (!k) return false;
      if (k === 'apple') { try { window.MusicKit.getInstance().volume = v; } catch (e) {} return true; }
      rdVolV = v; if (!rdVolT) rdVolT = setTimeout(() => { rdVolT = 0; const vo = rdN && rdN.volume; if (!vo || vo.max == null) return; rdPost('/volume', { value: vo.min + rdVolV * (vo.max - vo.min), zone: rdOnZ || rdN.zone || '' }).then(() => { vo.value = vo.min + rdVolV * (vo.max - vo.min); }).catch(() => {}); }, 200); return true; }; /* 형 12/11 '카드가 어디에?': 앱(데모)에선 /rl/now를 데모가 답해서 Roon 상태를 못 봤음 → Connect에 직접 물어봄 (followDemo와 같은 길) */
    /* 형 12/11 '외부 DAC로 나와도 제어 버튼은 있어야 — 누워서 컴까지 가기 싫어': 재생/멈춤·정지·볼륨 */
    const RCI = { play: '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l10.5-6.5z"/></svg>', pause: '<svg viewBox="0 0 24 24"><path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z"/></svg>', stop: '<svg viewBox="0 0 24 24"><path d="M6.5 6.5h11v11h-11z"/></svg>' };
    const rdCtlH = (n) => { const pl = !!(n && n.state === 'playing'), v = n && n.volume && n.volume.value != null && isFinite(n.volume.value) ? Math.round(n.volume.value) : null;
      return '<div class="rd-ctl"><button type="button" data-rc="' + (pl ? 'pause' : 'play') + '" aria-label="' + (pl ? 'Pause' : 'Play') + '">' + (pl ? RCI.pause : RCI.play) + '</button><button type="button" data-rc="stop" aria-label="Stop">' + RCI.stop + '</button><span class="rd-vol"><button type="button" data-rv="-1" aria-label="Volume down">−</button><i>' + (v == null ? 'VOL' : v) + '</i><button type="button" data-rv="1" aria-label="Volume up">+</button></span></div>'; };
    /* 형 12/11 '볼륨 꾹 누르면 연속으로': 누르면 한 칸, 0.4초 넘게 누르고 있으면 0.15초마다 계속. 숫자는 그 자리에서 바로 바뀌고 손을 떼면 Roon 값으로 다시 맞춤 */
    let rvHold = null; const rvSend = () => { const h = rvHold; if (!h) return; const vo = rdN && rdN.volume; if (vo && vo.value != null) { vo.value = Math.max(vo.min != null ? vo.min : 0, Math.min(vo.max != null ? vo.max : 100, vo.value + 2 * h.d)); const t = h.b.parentNode && h.b.parentNode.querySelector('i'); if (t) t.textContent = Math.round(vo.value); }
      rdPost('/volume', { step: 2 * h.d, zone: rdOnZ || (rdN && rdN.zone) || '' }).catch(() => {}); };
    const rvStop = () => { if (!rvHold) return; clearTimeout(rvHold.t); clearInterval(rvHold.i); rvHold = null; setTimeout(() => rdNowGet().then(() => rdDraw()), 500); };
    rds.addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-rv]'); if (!b) return; e.preventDefault(); rvStop(); rvHold = { b, d: +b.dataset.rv }; rvSend(); rvHold.t = setTimeout(() => { if (rvHold) rvHold.i = setInterval(rvSend, 150); }, 400); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((k) => rds.addEventListener(k, (e) => { if (k !== 'pointerleave' || (e.target.closest && e.target.closest('[data-rv]'))) rvStop(); }, true));
    const rdCtl = (b) => { const z = rdOnZ || (rdN && rdN.zone) || ''; b.disabled = true; const done = () => setTimeout(() => { rdNowGet().finally(() => { b.disabled = false; rdDraw(); }); }, 700);
      if (b.dataset.rv) rdPost('/volume', { step: 2 * +b.dataset.rv, zone: z }).catch(() => {}).finally(done);
      else rdPost('/control', { action: b.dataset.rc, zone: z }).then(() => { if (rdN) rdN.state = b.dataset.rc === 'play' ? 'playing' : 'paused'; }).catch(() => {}).finally(done); };
    const rdDraw = () => { rds.innerHTML = '<div class="al-sh"><div class="al-grab"></div><div class="al-bar"><div class="al-src">' + [['radio', 'Radio'], ['apple', 'Apple Music'], ['roon', 'Roon']] /* 형 12/11: 우리 라디오가 제일 앞 */.filter(([k]) => k !== 'roon' || RDROON()).map(([k, n]) => '<button data-rsrc="' + k + '"' + (k === rdSrc ? ' class="on"' : '') + '>' + (k === 'roon' ? SRCI.roon + '<span class="rd-rw"></span>' : k === 'apple' ? SRCI.apple + '<span class="rd-rw"></span>' : '<svg class="si" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M10 8.6 15.4 12 10 15.4Z" style="fill:currentColor;stroke:none"/></svg><span>AP Radio</span>') /* 우리 방송 = AP Radio + Analog Play 로고 모양 (형 2026-12-08) */ + '</button>').join('') + '</div></div><div class="al-list">' + rdBody() + '</div></div>'; try { window.__i18n && window.__i18n.apply(rds); } catch (e) {} };
    /* 형 12/11 'AP Radio에 우리 Discovery 채널만': Discovery 662장 편성표(disc-radio.json) — 시계 기준이라 누가 언제 켜든 같은 시각엔 같은 곡. 소리는 각자 Apple Music(구독자) */
    let DRD = null, drdP = null; const drdLoad = () => DRD ? Promise.resolve(DRD) : (drdP || (drdP = fetch('./disc-radio.json?v=4').then((r) => r.json()).then((j) => { let c = 0; j.p.forEach((p) => { p.s = c; p.d = p[4].reduce((a, x) => a + x[1], 0); c += p.d; }); j.tot = c; DRD = j; return j; }).catch((e) => { drdP = null; throw e; })));
    const drdAt = (ms) => { const P = DRD.p, pos = (((ms / 1000 - DRD.epoch) % DRD.tot) + DRD.tot) % DRD.tot; let lo = 0, hi = P.length - 1; while (lo < hi) { const md = (lo + hi + 1) >> 1; if (P[md].s <= pos) lo = md; else hi = md - 1; } let off = pos - P[lo].s, ti = 0; while (ti < P[lo][4].length - 1 && off >= P[lo][4][ti][1]) { off -= P[lo][4][ti][1]; ti++; } return { pi: lo, ti, off }; };
    const DRD_T = 'Analog Play Discovery', drdOn = () => !!(window.__amSt && window.__amSt.id === 'disc');
    const drdRow = () => { if (!DRD) { drdLoad().then(() => { if (rds.classList.contains('open') && rdSrc !== 'apple' && rdSrc !== 'roon') rdDraw(); }).catch(() => {}); } const a = DRD ? drdAt(Date.now()) : null, P = DRD && DRD.p, cur = a && P[a.pi], nx = a && P[(a.pi + 1) % P.length];
      return alRowH({ title: DRD_T, artist: 'AP Radio · Apple Music', img: './radio/logo/ap.jpg?v=2' }, 'data-rdisc="1"').replace('class="al-row"', 'class="al-row' + (drdOn() ? ' on' : '') + '"'); }; /* 형 12/11 '우리 로고 넣고 방송국 이름 넣어서 제일 위에': 곡목은 재생 화면에서 */
    const drdPlay = () => drdLoad().then(() => { const a = drdAt(Date.now()), P = DRD.p, ids = []; for (let k = 0; k < 4; k++) P[(a.pi + k) % P.length][4].forEach((x, j) => { if (k === 0 && j < a.ti) return; ids.push(x[0]); }); return window.apAM.playSongs(ids, a.off, tuner ? Math.max(0.05, tuner.vol) : null); });
    /* 형 12/11 'AP Radio 곡목이 안 나와': 지금 나오는 곡(Apple Music이 실제로 트는 곡)으로 작곡가·작품·악장, 그리고 다음 편성 */
    window.__discInfo = () => { if (!DRD || !drdOn()) return null; let it = null; try { it = window.MusicKit.getInstance().nowPlayingItem; } catch (e) {} const P = DRD.p; let pi = -1, tt = '';
      if (it) { const id = String((it.playParams && (it.playParams.catalogId || it.playParams.id)) || it.id || ''); if (!DRD.ix) { DRD.ix = {}; P.forEach((p, i) => p[4].forEach((x) => { DRD.ix[x[0]] = i; })); } if (DRD.ix[id] != null) pi = DRD.ix[id]; tt = it.title || ''; }
      if (pi < 0) pi = drdAt(Date.now()).pi; const c = P[pi], n = P[(pi + 1) % P.length]; const mv = tt.indexOf(':') > 0 ? tt.slice(tt.lastIndexOf(':') + 1).trim() : (tt && tt !== c[2] ? tt : ''); /* 형 12/11 '중복': 곡 이름에서 작품명 앞부분 빼고 악장만 */
      return { comp: c[1], work: c[2], perf: c[5] || '', mv, track: tt, img: String(c[3] || '').replace('120x120bb', '600x600bb'), next: n[1] + ' — ' + n[2] }; };
    setInterval(() => { if (drdOn()) try { radioHud(); } catch (e) {} }, 4000);
    window.__discTap = (b) => { if (drdOn()) window.__rdExtStop(); else rdPlayDisc(b); };
    window.__discNext = () => { if (drdOn()) drdPlay().catch(() => {}); };   /* 편성 네 개(약 2시간)가 끝나면 그 시각 편성으로 다시 */
    const rdPlayDisc = (b) => { const W = window.apAM; if (!W) return; if (!W.on) { W.signIn().then(() => rdDraw()).catch(() => {}); return; } b.classList.add('on');
      try { if (tuner && tuner.on) tuner.power(false); } catch (z) {} rdRoonStop(); window.__amSt = { id: 'disc', title: DRD_T }; drdPlay().then(() => { rds.classList.remove('open'); try { radioHud(); } catch (z) {} }).catch(() => { window.__amSt = null; b.classList.remove('on'); rdDraw(); }); };
    window.__discPower = () => { const W = window.apAM; if (!W || !W.on) return false; rdPlayDisc(document.createElement('button')); return true; };
    const rdPlayAm = (ra) => { const x = rdAm[+ra.dataset.ra], W = window.apAM; if (!x || !W) return; if (!W.on) { W.signIn().then(() => { rdAm = null; rdDraw(); }).catch(() => {}); return; } ra.classList.add('on');
        try { if (tuner && tuner.on) { tuner.power(false); } } catch (z) {} rdRoonStop(); window.__amSt = { id: x.id, title: x.title }; W.playStation(x.id, tuner ? Math.max(0.05, tuner.vol) : null).then(() => { /* 형 12/11: 옮겨 갈 때 볼륨은 라디오 밀대 자리 그대로 */ rds.classList.remove('open'); try { radioHud(); } catch (z) {} }).catch(() => { window.__amSt = null; ra.classList.remove('on'); }); };
    const rdPlayRk = (rk) => { const x = rdL[+rk.dataset.rk]; if (!x) return; rk.classList.add('on'); rdPlayErr = ''; rdOn = x.title; rdOnZ = ''; window.__rdRoon = x.title; /* 형 12/11: Connect가 오류라 해도 Roon은 틀 수 있음 → 처음부터 '우리가 건 Roon 방송'으로 두어야 FM·Apple로 옮길 때 끔 */
      try { window.apAM && window.apAM.stopStation(); } catch (z) {} window.__amSt = null; try { if (tuner && tuner.on) tuner.power(false); } catch (z) {} /* 형 12/11 '애플·룬·우리꺼 세 군데서 소리 겹침': 누르는 순간 다른 방송부터 끔 (예전엔 성공 답을 받아야 껐음) */
      const ok = (zn) => { rdOn = x.title; rdOnZ = String(zn || ''); window.__rdRoon = x.title; rdPlayErr = ''; try { radioHud(); } catch (z) {} rdDraw(); rdScr(); rdNowGet().then(() => rdDraw()); };
      const fail = (msg) => { let k = 0; const soft = /재생 메뉴|play menu/i.test(String(msg)); if (soft) { rk.classList.remove('on'); rdDraw(); } /* 형 12/11 '재생창 떴다가 사라짐': Connect는 방송을 누르면 Roon이 이미 틀었는데도 '재생 메뉴가 없습니다'라고 답함(기록 확인) → 카드는 그대로 두고 Roon이 실제로 안 트는지만 10초 동안 지켜봄 */
      const chk = () => rdNowGet().then((n) => { if (n && n.ok && (n.state === 'playing' || n.state === 'loading') && n.zone !== 'demo') { ok(n.zone); return; } if (++k < (soft ? 7 : 3)) { setTimeout(chk, 1500); return; } rk.classList.remove('on'); rdOn = ''; rdOnZ = ''; window.__rdRoon = ''; rdPlayErr = msg; rdDraw(); }); setTimeout(chk, 1200); }; /* Connect가 '재생 메뉴가 없습니다'라고 해도 Roon은 이미 틀고 있을 때가 있음 → 2초 뒤 Roon이 재생 중이면 성공으로 */
      rnPost('/rl/library/radio/play', { root: rdRoot, n: x.n, title: x.title }).then((r) => { if (r && r.ok) ok(r.zone); else fail(r && r.error === undefined ? 'Update Analog Play Connect to play Roon radio.' : String((r && r.error) || 'Could not play.')); }).catch(() => fail('Update Analog Play Connect to play Roon radio.')); };
    setInterval(async () => { if (!rds.classList.contains('open') || rdSrc !== 'roon' || !rdOn || rvHold) return; await rdNowGet(); const l = rds.querySelector('.al-list'), y = l ? l.scrollTop : 0; rdDraw(); const l2 = rds.querySelector('.al-list'); if (l2) l2.scrollTop = y; }, 5000); /* 곡목이 바뀌면 카드도 */
    rds.addEventListener('click', (e) => { if (e.target === rds) { rds.classList.remove('open'); return; } const sb = e.target.closest('[data-rsrc]'); if (sb) { rdSrc = sb.dataset.rsrc; rdPicked = true; try { localStorage.setItem('apRdSrc', rdSrc); } catch (x) {} rdDraw(); rdScr(); return; }
      if (e.target.closest('.rd-amin')) { window.apAM && window.apAM.signIn().then(() => { rdAm = null; rdDraw(); }).catch(() => {}); return; }
      const ra = e.target.closest('[data-ra]'); if (ra && rdAm) { rdPlayAm(ra); return; } const rdc = e.target.closest('[data-rdisc]'); if (rdc) { if (drdOn()) { window.__rdExtStop(); rdDraw(); } else rdPlayDisc(rdc); return; }
      const rr = e.target.closest('[data-rr]'); if (rr) { rds.classList.remove('open'); const t = $('rlist') && $('rlist').querySelector('[data-r="' + rr.dataset.rr + '"]'); if (t) t.click(); return; }
      const rc = e.target.closest('[data-rc]'); if (rc) { rdCtl(rc); return; } if (e.target.closest('[data-rv]')) return; /* 볼륨 −+는 누르는 동안 (아래) */
      const rk = e.target.closest('[data-rk]'); if (rk && rdL) rdPlayRk(rk); }); /* 이 기기 방송은 끄고 Roon에서 — 두 군데서 안 나게 */
    /* 화면 목록(오른쪽·아래 줄)도 시트 맨 앞 칸부터 (형 2026-12-08 '애플·룬 다음이 우리 AP인데 우리께 먼저 나옴'): Apple Music(로그인) → Roon(Connect) → AP Radio. 칸을 직접 고르면 그걸로 */
    const rdScrL = () => rdSrc === 'apple' && rdAm && rdAm.length ? rdAm.map((x, i) => ({ a: 'data-ra="' + i + '"', t: x.title })) : rdSrc === 'roon' && rdL && rdL.length ? rdL.map((x, i) => ({ a: 'data-rk="' + i + '"', t: x.title })) : null;
    window.__rdScrH = (m) => { const L = rdScrL(); if (!L) { if (rdSrc === 'apple' && !rdAm) setTimeout(rdAmLoad, 0); if (rdSrc === 'roon' && !rdL && !rdErr) setTimeout(rdLoad, 0); return null; } return L.map((x) => '<button ' + x.a + '>' + (m === 'strip' ? esc(x.t) : '<i></i><span>' + esc(x.t) + '<small></small></span>') + '</button>').join(''); };
    window.__rdScrClick = (b) => { if (b.dataset.ra != null && rdAm) { if (!rdAm[+b.dataset.ra]) return; rdPlayAm(b); } else if (b.dataset.rk != null && rdL) rdPlayRk(b); };
    window.__rdCur = (b) => { if (tuner && tuner.on) return false; if (b.dataset.ra != null) { const x = rdAm && rdAm[+b.dataset.ra]; return !!(x && window.__amSt && window.__amSt.id === x.id); } const x = rdL && rdL[+b.dataset.rk]; return !!(x && rdOn === x.title); };
    const rdScr = () => { try { window.__rlistFill && window.__rlistFill(); } catch (e) {} try { if (RAD()) buildStrip(); } catch (e) {} };
    let rdPicked = false, tvPicked = false;
    const srcAuto = () => { const am = !!(window.apAM && window.apAM.on); if (deck === 'radio' || deck === 'dab') rdProbe(); /* Connect 확인은 라디오일 때만 */ if (!rdPicked) { const k = am ? 'apple' : RDROON() ? 'roon' : 'radio'; if (k !== rdSrc) { rdSrc = k; rdScr(); } } if (!tvPicked && am && tvSrc !== 'apple') { tvSrc = 'apple'; tvLists(); } };
    window.__srcAuto = srcAuto; [800, 2000, 4000, 8000].forEach((t) => setTimeout(srcAuto, t));
    let rdFirst = true; window.__rdSheet = () => { rdProbe(); if (rdFirst) { rdFirst = false; if (window.apAM && window.apAM.on) rdSrc = 'apple'; } rdDraw(); rds.classList.add('open'); };
    ab.addEventListener('click', () => { if (deck === 'tv' || deck === 'radio' || deck === 'dab') return; if (PHONE) { draw(); al.classList.add('open'); return; } lb.classList.add('open'); lbLoad(); lbHead(); });
    al.addEventListener('click', (e) => { if (dkTap(e, () => { const el = al.querySelector('.al-list'); if (el) { el.innerHTML = body(); el.scrollTop = 0; } })) return; if (pkTap(e, () => { const el = al.querySelector('.al-list'); if (el) { el.innerHTML = body(); el.scrollTop = 0; } })) return; { const pr = e.target.closest('[data-pk]'); if (pr) { pkGo(pr.dataset.pk, pr, () => al.classList.remove('open')); return; } } /* 명반 */ const rl = e.target.closest('.al-rl'); if (rl) { rl.classList.remove('spin'); void rl.offsetWidth; rl.classList.add('spin'); if (src === 'apple') { amSt = ''; draw(); } else if (src === 'local') { lc = null; lcErr = ''; draw(); } else if (src === 'roon') { if (rlib) { rlib = null; rlibLoad(null, 'refresh'); } rnErr = ''; rnBusy = false; rnLoad(rnQ); } return; } /* 새로고침: 목록 새로 받기 (데스크탑 Reload 와 같음) */ if (e.target.closest('.al-vw') && src === 'my') { try { if (localStorage.getItem('apMyView') === 'cd') localStorage.removeItem('apMyView'); else localStorage.setItem('apMyView', 'cd'); } catch (x) {} draw(); return; } if (e.target.closest('.al-vw')) { alV = alV === 'grid' ? 'list' : 'grid'; al.dataset.v = alV; try { localStorage.setItem('apAlView', alV); } catch (x) {} e.target.closest('.al-vw').innerHTML = alVwI(); return; } if (e.target.closest('.al-top')) { const el = al.querySelector('.al-list'); if (el) el.scrollTo({ top: 0, behavior: 'smooth' }); return; } const sb = e.target.closest('[data-src]'); if (sb) { src = sb.dataset.src; lcN = 100; try { localStorage.setItem('apAlSrc', src); } catch (x) {} draw(); return; }
      if (src === 'my' && window.apMy && window.apMy.tap(e, draw, myPlay)) return; /* 내 앨범 선반 */
      const lr = e.target.closest('[data-lc]'); if (lr) { const x = lc && lc[+lr.dataset.lc]; if (!x) return; lr.classList.add('on'); al.classList.remove('open'); setTimeout(() => lcPut(x.id), 120); return; }
      const rr = e.target.closest('[data-rn]'); if (rr) { const x = rnL && rnL[+rr.dataset.rn]; if (!x) return; rr.classList.add('on'); al.classList.remove('open'); setTimeout(() => rpPut(x.u, x.b, x), 120); return; }
      if (e.target.closest('.al-amin')) { amIn(); return; } const ar = e.target.closest('[data-am]'); if (ar) { const x = amL && amL[+ar.dataset.am]; if (!x) return; ar.classList.add('on'); al.classList.remove('open'); amPut(x.am); return; } /* Apple Music */
      const r = e.target.closest('.al-row'); if (r) { try { sessionStorage.setItem('apPick', String(Date.now())); localStorage.setItem('apLast', 'demo'); localStorage.setItem('apDemoAlbum', r.dataset.id); const u = new URL(location.href); u.searchParams.set('deck', deck); u.searchParams.set('demo', '1'); u.searchParams.delete('am'); u.searchParams.delete('id'); u.searchParams.delete('now'); u.searchParams.delete('rp'); history.replaceState(null, '', u); } catch (x) {} /* 지금 기기 그대로 */ al.classList.remove('open'); setTimeout(() => location.reload(), 120); return; } /* 고르면 그 앨범을 기기에 다시 올림 (데모: 새로 불러오기) */
      if (!e.target.closest('.al-sh')) al.classList.remove('open'); });
    setInterval(() => { ab.style.display = ''; ab.setAttribute('aria-label', deck === 'tv' ? 'Videos' : deck === 'radio' || deck === 'dab' ? 'Stations' : 'Albums'); }, 300);   /* 라디오는 앨범이 없음, TV는 영상 고르기 (형 2026-12-08) */
    if (!ATLAS && parent === window) { document.documentElement.classList.add('solo'); /* 혼자 열린 감상실 (형 2026-12-04): 왼쪽 Analog Play 로고가 처음으로 가는 길 → 오른쪽 × 는 겹쳐서 뺌. Atlas 안에서 열릴 때만 × */ const hb = document.createElement('button'); hb.type = 'button'; hb.className = 'homebtn'; hb.setAttribute('aria-label', 'Home'); hb.innerHTML = PHONE ? '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4.35" class="k"/><path d="M10.83 10.1l3.16 1.9-3.16 1.9z"/></svg><svg class="wm" viewBox="527.5 133 372 38"><path d="M528.21,163.19v-14.67c0-7.15,3.85-11.01,11-11.01h12.47c7.16,0,11.01,3.86,11.01,11.01v14.67c0,2.39-1.29,3.67-3.67,3.67h-8.07c-2.38,0-3.67-1.28-3.67-3.67v-8h-3.67v8c0,2.39-1.28,3.67-3.66,3.67h-8.08C529.49,166.86,528.21,165.58,528.21,163.19ZM547.28,151.53v-8.88c0-.95-.51-1.47-1.47-1.47h-.73c-.95,0-1.47.52-1.47,1.47v8.88H547.28Z"/><path d="M566.35,163.19v-18.34c0-4.77,2.57-7.34,7.34-7.34h19.8c4.77,0,7.34,2.57,7.34,7.34v18.34c0,2.39-1.28,3.67-3.67,3.67h-8.07c-2.38,0-3.67-1.28-3.67-3.67v-20.54c0-.95-.51-1.47-1.46-1.47h-.74c-.95,0-1.47.52-1.47,1.47v20.54c0,2.39-1.28,3.67-3.66,3.67h-8.07C567.63,166.86,566.35,165.58,566.35,163.19Z"/><path d="M604.49,163.19v-14.67c0-7.15,3.85-11.01,11-11.01h12.48c7.15,0,11,3.86,11,11.01v14.67c0,2.39-1.28,3.67-3.67,3.67h-8.07c-2.38,0-3.67-1.28-3.67-3.67v-8h-3.66v8c0,2.39-1.29,3.67-3.67,3.67h-8.07C605.77,166.86,604.49,165.58,604.49,163.19ZM623.56,151.53v-8.88c0-.95-.51-1.47-1.46-1.47h-.74c-.95,0-1.46.52-1.46,1.47v8.88H623.56Z"/><path d="M642.63,159.52v-18.34c0-2.38,1.29-3.67,3.67-3.67h8.07c2.38,0,3.67,1.29,3.67,3.67v11.37h10.82c2.38,0,3.67,1.29,3.67,3.67v6.97c0,2.39-1.29,3.67-3.67,3.67h-18.89C645.2,166.86,642.63,164.29,642.63,159.52Z"/><path d="M729.92,155.86v-.74c0-.95.51-1.47,1.47-1.47h12.28c2.39,0,3.67,1.29,3.67,3.67v2.2c0,4.77-2.56,7.34-7.33,7.34h-16.14c-7.16,0-11.01-3.85-11.01-11v-7.34c0-7.15,3.85-11.01,11.01-11.01h12.47c7.15,0,11,3.2,11,9.17,0,2.39-1.28,3.67-3.67,3.67h-8.07c-2.38,0-3.66-1.28-3.66-3.67v-4.03c0-.95-.52-1.47-1.47-1.47h-.73c-.96,0-1.47.52-1.47,1.47v19.07c0,.96.51,1.47,1.47,1.47h.73c.95,0,1.47-.51,1.47-1.47v-4.4h-.55C730.43,157.32,729.92,156.81,729.92,155.86Z"/><path d="M758.34,163.19v-22.01c0-2.38,1.28-3.67,3.67-3.67h19.99c4.77,0,7.33,2.57,7.33,7.34v6.97c0,4.77-2.56,7.34-7.33,7.34h-8.26v4.03c0,2.39-1.28,3.67-3.66,3.67h-8.07C759.62,166.86,758.34,165.58,758.34,163.19ZM775.25,155.49h7.19c.84,0,1.5-.66,1.5-1.51v-.29c0-.84-.66-1.5-1.5-1.5h-7.19c-.85,0-1.51.66-1.51,1.5v.29C773.74,154.83,774.4,155.49,775.25,155.49Z"/><path d="M793,159.52v-18.34c0-2.38,1.28-3.67,3.66-3.67h8.07c2.39,0,3.67,1.29,3.67,3.67v11.37h10.82c2.39,0,3.67,1.29,3.67,3.67v6.97c0,2.39-1.28,3.67-3.67,3.67h-18.89C795.56,166.86,793,164.29,793,159.52Z"/><path d="M826.55,163.19v-14.67c0-7.15,3.85-11.01,11.01-11.01h12.47c7.15,0,11,3.86,11,11.01v14.67c0,2.39-1.28,3.67-3.66,3.67h-8.08c-2.38,0-3.66-1.28-3.66-3.67v-8h-3.67v8c0,2.39-1.29,3.67-3.67,3.67h-8.07C827.84,166.86,826.55,165.58,826.55,163.19ZM845.63,151.53v-8.88c0-.95-.52-1.47-1.47-1.47h-.73c-.96,0-1.47.52-1.47,1.47v8.88H845.63Z"/><path d="M874.6,163.19v-4.44c-6.46-.36-9.91-4.18-9.91-10.96v-6.61c0-2.38,1.29-3.67,3.67-3.67h8.07c2.39,0,3.67,1.29,3.67,3.67v12.47c0,.96.51,1.47,1.47,1.47h.73c.95,0,1.47-.51,1.47-1.47v-12.47c0-2.38,1.28-3.67,3.67-3.67h8.07c2.38,0,3.66,1.29,3.66,3.67v6.61c0,6.78-3.44,10.6-9.9,10.96v4.44c0,2.39-1.28,3.67-3.67,3.67h-7.33C875.88,166.86,874.6,165.58,874.6,163.19Z"/><circle cx="692.71" cy="151.95" r="18.38"/><circle cx="692.71" cy="151.95" r="7.98" class="k"/><path d="M690.55,148.47l5.82,3.48-5.82,3.48V148.47Z"/></svg>' /* 아이폰도 글자 로고까지 (형 2026-12-06: 위에 아이콘만 4개라 헷갈림) */ : '<svg viewBox="527.5 133 372 38"><path d="M528.21,163.19v-14.67c0-7.15,3.85-11.01,11-11.01h12.47c7.16,0,11.01,3.86,11.01,11.01v14.67c0,2.39-1.29,3.67-3.67,3.67h-8.07c-2.38,0-3.67-1.28-3.67-3.67v-8h-3.67v8c0,2.39-1.28,3.67-3.66,3.67h-8.08C529.49,166.86,528.21,165.58,528.21,163.19ZM547.28,151.53v-8.88c0-.95-.51-1.47-1.47-1.47h-.73c-.95,0-1.47.52-1.47,1.47v8.88H547.28Z"/><path d="M566.35,163.19v-18.34c0-4.77,2.57-7.34,7.34-7.34h19.8c4.77,0,7.34,2.57,7.34,7.34v18.34c0,2.39-1.28,3.67-3.67,3.67h-8.07c-2.38,0-3.67-1.28-3.67-3.67v-20.54c0-.95-.51-1.47-1.46-1.47h-.74c-.95,0-1.47.52-1.47,1.47v20.54c0,2.39-1.28,3.67-3.66,3.67h-8.07C567.63,166.86,566.35,165.58,566.35,163.19Z"/><path d="M604.49,163.19v-14.67c0-7.15,3.85-11.01,11-11.01h12.48c7.15,0,11,3.86,11,11.01v14.67c0,2.39-1.28,3.67-3.67,3.67h-8.07c-2.38,0-3.67-1.28-3.67-3.67v-8h-3.66v8c0,2.39-1.29,3.67-3.67,3.67h-8.07C605.77,166.86,604.49,165.58,604.49,163.19ZM623.56,151.53v-8.88c0-.95-.51-1.47-1.46-1.47h-.74c-.95,0-1.46.52-1.46,1.47v8.88H623.56Z"/><path d="M642.63,159.52v-18.34c0-2.38,1.29-3.67,3.67-3.67h8.07c2.38,0,3.67,1.29,3.67,3.67v11.37h10.82c2.38,0,3.67,1.29,3.67,3.67v6.97c0,2.39-1.29,3.67-3.67,3.67h-18.89C645.2,166.86,642.63,164.29,642.63,159.52Z"/><path d="M729.92,155.86v-.74c0-.95.51-1.47,1.47-1.47h12.28c2.39,0,3.67,1.29,3.67,3.67v2.2c0,4.77-2.56,7.34-7.33,7.34h-16.14c-7.16,0-11.01-3.85-11.01-11v-7.34c0-7.15,3.85-11.01,11.01-11.01h12.47c7.15,0,11,3.2,11,9.17,0,2.39-1.28,3.67-3.67,3.67h-8.07c-2.38,0-3.66-1.28-3.66-3.67v-4.03c0-.95-.52-1.47-1.47-1.47h-.73c-.96,0-1.47.52-1.47,1.47v19.07c0,.96.51,1.47,1.47,1.47h.73c.95,0,1.47-.51,1.47-1.47v-4.4h-.55C730.43,157.32,729.92,156.81,729.92,155.86Z"/><path d="M758.34,163.19v-22.01c0-2.38,1.28-3.67,3.67-3.67h19.99c4.77,0,7.33,2.57,7.33,7.34v6.97c0,4.77-2.56,7.34-7.33,7.34h-8.26v4.03c0,2.39-1.28,3.67-3.66,3.67h-8.07C759.62,166.86,758.34,165.58,758.34,163.19ZM775.25,155.49h7.19c.84,0,1.5-.66,1.5-1.51v-.29c0-.84-.66-1.5-1.5-1.5h-7.19c-.85,0-1.51.66-1.51,1.5v.29C773.74,154.83,774.4,155.49,775.25,155.49Z"/><path d="M793,159.52v-18.34c0-2.38,1.28-3.67,3.66-3.67h8.07c2.39,0,3.67,1.29,3.67,3.67v11.37h10.82c2.39,0,3.67,1.29,3.67,3.67v6.97c0,2.39-1.28,3.67-3.67,3.67h-18.89C795.56,166.86,793,164.29,793,159.52Z"/><path d="M826.55,163.19v-14.67c0-7.15,3.85-11.01,11.01-11.01h12.47c7.15,0,11,3.86,11,11.01v14.67c0,2.39-1.28,3.67-3.66,3.67h-8.08c-2.38,0-3.66-1.28-3.66-3.67v-8h-3.67v8c0,2.39-1.29,3.67-3.67,3.67h-8.07C827.84,166.86,826.55,165.58,826.55,163.19ZM845.63,151.53v-8.88c0-.95-.52-1.47-1.47-1.47h-.73c-.96,0-1.47.52-1.47,1.47v8.88H845.63Z"/><path d="M874.6,163.19v-4.44c-6.46-.36-9.91-4.18-9.91-10.96v-6.61c0-2.38,1.29-3.67,3.67-3.67h8.07c2.39,0,3.67,1.29,3.67,3.67v12.47c0,.96.51,1.47,1.47,1.47h.73c.95,0,1.47-.51,1.47-1.47v-12.47c0-2.38,1.28-3.67,3.67-3.67h8.07c2.38,0,3.66,1.29,3.66,3.67v6.61c0,6.78-3.44,10.6-9.9,10.96v4.44c0,2.39-1.28,3.67-3.67,3.67h-7.33C875.88,166.86,874.6,165.58,874.6,163.19Z"/><circle cx="692.71" cy="151.95" r="18.38"/><circle cx="692.71" cy="151.95" r="7.98" class="k"/><path d="M690.55,148.47l5.82,3.48-5.82,3.48V148.47Z"/></svg>'; /* 데스크탑은 형의 가로형 로고 (2026-12-03) */ document.body.appendChild(hb); hb.addEventListener('click', close); }   /* 로고 판 = 첫 화면으로 (형 2026-12-03) */
}
if ($('uitog')) $('uitog').addEventListener('click', () => document.documentElement.classList.toggle('ui-off'));
if (!MINI) { /* 사용법 ? 단추 → 튜토리얼 (형 2026-12-04): 누르면 화면이 어두워지고 바늘·버튼·슬라이더 바로 위에 설명. 아무 데나 누르면 닫힘. 글은 영어 원문 → i18n이 번역 */
  const qb = document.createElement('button'); qb.type = 'button'; qb.id = 'hpbtn'; qb.className = 'hpbtn'; qb.setAttribute('aria-label', 'How to use'); qb.title = 'How to use';
  qb.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M9.4 9.3a2.7 2.7 0 0 1 5.2 1c0 1.8-2.6 2.3-2.6 4"/><path d="M12 17.3v.01"/></svg>';
  const tu = document.createElement('div'); tu.id = 'tut'; tu.className = 'tut'; document.body.append(qb, tu);
  if (PHONE) { const fitOpt = () => { const o = $('pp-opt'), p = o && o.closest('.pp'); const r = o && o.getBoundingClientRect(), pr = p && p.getBoundingClientRect(); if (!r || !r.height || !pr || !pr.width) { qb.style.top = qb.style.right = ''; return; }  const cy = Math.round(r.top + Math.min(r.height, 52) / 2 - 22), rt = Math.round(innerWidth - pr.right - 4) + 'px'; if (qb.style.top !== cy + 'px') qb.style.top = cy + 'px'; if (qb.style.right !== rt) qb.style.right = rt; const tx = parseFloat(o.style.translate) || 0, bR = r.right - tx, bL = r.left - tx, lim = pr.right + 4 - (qb.offsetWidth ? 44 + 6 : 4); /* ? 단추가 안 보이면(가로) 그 자리 비워 두지 않음 */ { const n = +o.dataset.n || 2, av = Math.floor(lim - pr.left), want = n > 2 && (n - 2) * 44 + 80 > av ? av + 'px' : ''; if (o.style.getPropertyValue('--w') !== want) { if (want) o.style.setProperty('--w', want); else o.style.removeProperty('--w'); } } /* 형 2026-12-07: 아이콘 다섯 개 + ? 가 한 줄에 다 안 들어가면 아이콘 줄을 좁힘 */ let nd = Math.min(0, lim - bR); if (innerWidth <= innerHeight) nd = Math.max(nd, pr.left - bL); /* 형 2026-12-11 가로: 동그라미 줄이 조작판보다 넓으면 왼쪽으로 늘어나게 둠 */ if (Math.abs(nd - tx) > 0.5) o.style.translate = nd ? Math.round(nd) + 'px 0' : ''; }; window.__fitOpt = fitOpt; setInterval(fitOpt, 250); }   /* 형 2026-12-07: 색상 누르면 아이콘 줄이 ? 자리에 떴다가 비켜 가며 왔다갔다 → 그리는 순간 바로 제자리 */   /* 형 2026-12-07 가로: 아이콘 줄이 ? 자리까지 오면 왼쪽으로 비켜 섬 (L45와 ? 겹침) */ /* 형 2026-12-06: 아이폰은 ? 를 기기 모델 줄 오른쪽 끝에 */
  /* 기기 부품 자리 (3D 좌표) — 모든 기기·모델 (형 2026-12-04). [자리, 제목, 설명, 말풍선 방향] */
  const mid = (...ps) => ps[0].map((_, k) => ps.reduce((a, p) => a + p[k], 0) / ps.length);
  const BTNS = '◀◀ Previous · ▶❚❚ Play/Pause · ■ Stop · ▶▶ Next', VOLD = 'Drag right for louder, left for softer';
  const parts = () => { try {
    if (deck === 'lp') { let [sx, sy] = stylusXY(S.al); if (model === 'modern') { const q = stylusXY(S.al + Math.PI), px = (sx + q[0]) / 2, py = (sy + q[1]) / 2; sx += (px - sx) * 0.35; sy += (py - sy) * 0.35; } /* LP1: 바늘 점이 볼륨 점과 겹쳐서 팔 안쪽으로 (형 2026-12-05) */
      return [[[sx, sy, 0.016], 'Tonearm', 'Drag it onto the record to play. Lift it to stop.', 'above'],
        [[...(model === 'compact' ? [CPF.btn[1], CPF.y - 0.004, CPF.z] : [bxo() - 0.117, byo() - 0.168, btnZ()]), /* LP 4: 앞면 버튼 */ /* 점은 PLAY 위에 — 가운데 PAUSE는 눌러도 하는 일이 없어서 (형 2026-12-05) */], 'Buttons', 'First track · Pause · Stop', 'below'],
        [model === 'compact' ? [CPF.kx, CPF.y - 0.012, CPF.z] : model === 'dj' ? [DJF.x, DJF.y0, fadZ()] : [FAD.y0 + fdx() + (S.faderY || 0), fcy(), fadZ()], 'Volume', model === 'dj' || model === 'compact' ? 'Turn the knob' : 'Slide to change the volume', model === 'dj' ? 'above' : model === 'compact' ? 'below' : 'right']]; }
    if (deck === 'cd' && CD2ON()) return [[mid(...[0, 1, 2, 3].map((k) => CDX().btnPos(k))), 'Buttons', BTNS, 'below'], [CDX().btnPos(4), 'Power', 'Turn on or off', 'left'],
      [mid(...CDX().lidQuad()), 'Lid', 'Tap to open or close', 'above'], [CDX().knobPos(), 'Volume', cdModel === 3 ? 'Hold + or − to change' : VOLD, 'right']];
    if (deck === 'cd') return [[mid(...CD.BTN_X.map((x) => [x, CD.BTN_Y, CD.BTN_Z])), 'Buttons', BTNS, 'above'], [[CD.D[0], CD.D[1], CD.DISC_Z], 'Disc', 'Tap to play or pause', 'above'],
      [[CD.PWR[0], CD.Y0 - 0.004, CD.PWR[1]], 'Power', 'Turn on or off', 'left'], [[CD.FKNOB[0], CD.Y0 - (CD.FKNOB_D || 0.018), CD.FKNOB[1]], 'Volume', VOLD, 'right']];
    if (deck === 'tape' && T3ON()) return [[mid(...[5, 1, 2, 3].map((k) => tape3.keyPos(k))), 'Keys', 'Stop/Eject · Rewind · Play · Fast-forward', 'below'], [mid(...tape3.doorQuad('door')), 'Door', 'Tap to open. Tap the tape to take it out.', 'above'], [tape3.knobPos(), 'Volume', 'Hold + or − to change', 'right']];
    if (deck === 'tape' && T2ON()) return [[mid(...[0, 1, 2, 3, 4, 5].map((k) => tape2.keyPos(k))), 'Keys', 'Eject · Rewind · Play · Fast-forward · Pause · Stop', 'below'],
      [mid(...tape2.doorQuad('door')), 'Door', 'Tap to open. Tap the tape to take it out.', 'above'], [tape2.pwrPos(), 'Power', 'Turn on or off', 'left'], [tape2.knobPos(), 'Volume', VOLD, 'right']];
    if (deck === 'tape') return [[mid(...TAPE.BTN_X.map((x) => [x, TAPE.BTN_Y, TAPE.BTN_Z])), 'Buttons', BTNS, 'left'],
      [mid(...tape.doorQuad('door')), 'Door', 'Tap to open. Tap the tape to take it out.', 'above'], [[(TAPE.SLD[0] + TAPE.SLD[1]) / 2, TAPE.KY - 0.004, TAPE.SLD[2]], 'Volume', 'Slide right for louder, left for softer', 'below']];
    if (deck === 'radio' && radio) { const R = RADIO, at = (x) => [x, radio.FY, R.KZ];
      return [[at((R.SLD[0] + R.SLD[1]) / 2), 'Volume', 'Slide to change the volume', 'below'], [at(0), 'Tuning', 'Swipe to find stations', 'above'],
        [at((R.BTN[1][0] + R.BTN[1][1]) / 2), '◀ ▶', 'Previous / next station', 'below'], [at((R.BTN[2][0] + R.BTN[2][1]) / 2), '⏻', 'Power on / off', 'above']]; }
    if (deck === 'dab' && dab) return [[mid(dab.btnPos(0), dab.btnPos(3)), 'Buttons', '⏻ Power · ■ Stop · ◀ ▶ Station', 'left'], [dab.knobPos(), 'Volume', 'Turn the knob or scroll', 'right']];
    if (deck === 'tv' && tvR) { const o = [[tvR.chPos(), 'Channel', 'Tap for the next channel. Drag or scroll to step.', 'right'], [tvR.volPos(), 'Volume', 'Drag or scroll', 'right']];
      if (tvModel !== 2) o.unshift([tvR.btnPos(0), 'Power', 'Red button: on / off', 'below'], [tvR.btnPos(1), 'Next video', 'Silver button', 'left']); return o; }
  } catch (e) {} return []; };
  /* 화면 단추 (모든 기기 공통) */
  const uiP = () => [['#albtn', 'Albums', 'Pick an album'], ['#stbtn', 'Settings', 'Language · sources · sound'], ['#pp .t-now', 'Now playing', 'Track and time'],
    ['#pp-dev', 'Device', 'Pick a player and model'], ['#pp-view', 'View', 'Camera angle. Drag to rotate, pinch to zoom.'], ['#pp-col1', 'Scene', 'Background motion and color'], ['#pp-tune', 'Tuning', 'Body finish, record, label and parts'] /* 형 2026-12-10: 색상 칸 = 배경, 기기 마감은 튜닝 */, ['#pp-opt', 'Options', 'Choices for the tile you picked']]; /* 아이폰 (형 2026-12-04): 점만 보이고 누르면 그 설명 하나 */
  const PHD = { 'Drag or scroll': 'Drag', 'Turn the knob or scroll': 'Turn the knob', 'Tap for the next channel. Drag or scroll to step.': 'Tap for the next channel. Drag to step.' }; /* 아이폰엔 스크롤 없음 */
  const uiL = () => [['#albtn', 'Albums', 'Pick an album', 'below far2'], ['#uitog', 'Text', 'Show or hide the text on screen', 'below far'], ['#stbtn', 'Settings', 'Language · sources · sound', 'below'], [deck === 'tv' ? '#tvlist' : deck === 'radio' || deck === 'dab' ? '#rlist' : '#list', ...(deck === 'tv' ? ['Channels', 'Tap a channel to watch'] : deck === 'radio' || deck === 'dab' ? ['Stations', 'Tap a station to listen'] : ['Tracks', 'Tap a track to play it']), 'left'],
    ['#deck', 'Device', 'Switch the player', 'above'], ['#vw', 'View', 'Camera angle. Drag to rotate, scroll to zoom, right-drag to move.', 'above'], ['#look', 'Look', '3D, illustration or lines', 'above'],
    ['#col', 'Color', 'Change the body color', 'above'], ['#tune', 'Tuning', 'Extra touches', 'above'] /* 형 2026-12-06: 튜닝 칸 설명 '추가 꾸미기' */, ['#sndi', 'Sound', 'Original: music only. Vinyl: adds needle and surface noise.', 'above far']];
  const drawP = () => { const W = innerWidth, H = innerHeight, out = []; tu.classList.remove('pk');
    const pv = DEMO && devOut() && deck !== 'tv' && deck !== 'radio' && deck !== 'dab'; /* 아이폰 데모 소리: 웹은 볼륨을 못 바꿈 — 오해 없게 (형 2026-12-05) */
    for (const [P, t, d] of parts()) { const c = cdToScreen(P); if (c && c[0] > 8 && c[0] < W - 8 && c[1] > 60 && c[1] < H - 8) out.push([c[0], c[1], t, pv && t === 'Volume' ? 'With Roon output, this works. On this iPhone, use the side buttons.' : PHD[d] || d]); }
    for (const [q, t, d] of uiP()) { const e = document.querySelector(q); if (!e) continue; const r = e.getBoundingClientRect(); if (!r.width || !r.height || getComputedStyle(e).visibility === 'hidden') continue; out.push(q === '#albtn' || q === '#stbtn' ? [r.left + r.width / 2, r.bottom + 3, t, d] : [r.right - 11, r.top + 11, t, d]); } /* 아이콘을 가리지 않게: 위 단추는 아래 끝, 칸은 오른쪽 위 모서리 */
    tu.innerHTML = '<div class="tut-dim"></div><p class="tut-x"><b>Tap a dot to see what it does</b><small>Tap an empty spot to close</small></p>' + out.map(([x, y], k) => '<div class="tut-i ' + (y < H * 0.5 ? 'below' : 'above') + '" style="left:' + Math.round(x) + 'px;top:' + Math.round(y) + 'px;--k:' + k + '"><i></i><em></em><span><b></b><small></small></span></div>').join('');
    tu.querySelectorAll('.tut-i').forEach((el, k) => { el.querySelector('b').textContent = out[k][2]; el.querySelector('small').textContent = out[k][3]; }); };
  const fit = (sp) => { sp.style.marginLeft = ''; const r = sp.getBoundingClientRect(), W = innerWidth; const dx = r.left < 12 ? 12 - r.left : r.right > W - 12 ? W - 12 - r.right : 0; if (dx) sp.style.marginLeft = dx + 'px'; };
  const draw = () => { if (PHONE) return drawP(); const W = innerWidth, H = innerHeight, out = [], holes = [];
    for (const [P, t, d, side] of parts()) { const c = cdToScreen(P); if (c && c[0] > 0 && c[0] < W && c[1] > 0 && c[1] < H) { out.push([c[0], c[1], t, d, side]); holes.push([c[0], c[1], 30, 30]); } }
    for (const [q, t, d, side] of uiL()) { const e = document.querySelector(q); if (!e) continue; const r = e.getBoundingClientRect(); if (!r.width || !r.height || getComputedStyle(e).visibility === 'hidden') continue; /* 고정 위치 단추는 offsetParent가 없음 */
      const cx = r.left + r.width / 2, cy = q === '#list' ? r.top + Math.min(r.height, 120) / 2 : q === '#rlist' || q === '#tvlist' ? r.top + 24 : r.top + r.height / 2; /* 라디오·TV 목록은 기기 말풍선과 안 겹치게 맨 위 줄에 */
      holes.push(q === '#rlist' || q === '#tvlist' ? [cx, r.top + r.height / 2, r.width / 2 + 16, r.height / 2 + 16] : [cx, cy, r.width / 2 + 16, (q === '#list' ? Math.min(r.height, 120) : r.height) / 2 + 16]);
      out.push(side.startsWith('below') ? [cx, r.bottom + 4, t, d, side] : side === 'left' ? [r.left - 6, cy, t, d, side] : [cx, r.top - 4, t, d, side]); }
    /* 스포트라이트: 어두운 막에 부품 자리만 둥글게 뚫음 */
    const m = holes.map(([x, y, rx, ry]) => 'radial-gradient(' + Math.round(rx) + 'px ' + Math.round(ry) + 'px at ' + Math.round(x) + 'px ' + Math.round(y) + 'px, transparent 70%, #000 100%)').join(',');
    tu.innerHTML = '<div class="tut-dim"></div><p class="tut-x">Tap anywhere to close</p>' + out.map(([x, y, t, d, sd], k) => '<div class="tut-i ' + sd + '" style="left:' + Math.round(x) + 'px;top:' + Math.round(y) + 'px;--k:' + k + '"><i></i><em></em><span><b></b><small></small></span></div>').join('');
    { const dm = tu.querySelector('.tut-dim'); dm.style.webkitMaskImage = dm.style.maskImage = m || 'none'; dm.style.webkitMaskComposite = 'source-in'; dm.style.maskComposite = 'intersect'; } /* 구멍은 어두운 막에만 */
    tu.querySelectorAll('.tut-i').forEach((el, k) => { el.querySelector('b').textContent = out[k][2]; el.querySelector('small').textContent = out[k][3]; });
    requestAnimationFrame(() => tu.querySelectorAll('.tut-i span').forEach((sp) => { const r = sp.getBoundingClientRect(); const dx = r.left < 12 ? 12 - r.left : r.right > W - 12 ? W - 12 - r.right : 0; if (dx) sp.style.marginLeft = dx + 'px'; })); /* 화면 밖으로 안 나가게 — 번역이 끝난 다음 재기 */ };
  const open = () => { document.documentElement.classList.add('tut-on'); tu.classList.add('on'); draw(); };
  const close = () => { document.documentElement.classList.remove('tut-on'); tu.classList.remove('on'); };
  qb.addEventListener('click', (e) => { e.stopPropagation(); tu.classList.contains('on') ? close() : open(); });
  tu.addEventListener('click', (e) => { if (!PHONE) return close(); const it = e.target.closest('.tut-i'), cur = tu.querySelector('.tut-i.show'); if (!it && !cur) return close(); /* 형 2026-12-10: ? 단추가 설정으로 가서, 설명 없는 빈 곳을 누르면 닫힘 */ if (cur) cur.classList.remove('show'); if (it && it !== cur) { it.classList.add('show'); fit(it.querySelector('span')); } tu.classList.toggle('pk', !!tu.querySelector('.tut-i.show')); }); /* 설명이 뜨면 위 안내는 숨김 */ /* 아이폰: 점을 누르면 그 설명, 빈 곳을 누르면 설명만 닫힘 — 끝내기는 ? */
  addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  addEventListener('resize', () => { if (tu.classList.contains('on')) draw(); });
  addEventListener('aplang', () => { if (tu.classList.contains('on')) draw(); });
} /* 전체 숨김 (형 2026-11-30) */
// 일러스트 모드 (형 2026-12-01 시안): 같은 3D를 납작한 면 색으로 — 지금은 LP만
const LINE_ON = (() => { try { return localStorage.getItem('apLineBtn') === '1'; } catch (e) { return false; } })();   /* 형 2026-12-06: LINE은 뺌 (효과 없고 심심) — 다시 켜기: localStorage apLineBtn='1' */
let toon = (() => { try { const t = +(localStorage.getItem('alListenToon') || 0) || 0; return PHONE ? 0 : t === 2 && !LINE_ON ? 0 : t;   /* 아이폰은 늘 3D (형 2026-12-07) */ } catch (e) { return 0; } })(); /* 0 = 3D · 1 = 일러스트(면+선) · 2 = 선만 (형 2026-12-01) */
{ const bg = $('tbg'); if (bg) { const show = () => bg.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.b === dbgPick)); show(); bg.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || !DBG[b.dataset.b]) return; e.stopPropagation(); dbgPick = b.dataset.b; show(); document.documentElement.classList.toggle('toon-light', toon >= 1 && !PHONE && dbgPick === 'white'); try { localStorage.setItem('alToonBg', dbgPick); } catch (x) {} }); } } /* ILLUST·LINE 배경색 */
{ const lk = $('look'); if (lk && !LINE_ON) { const lb = lk.querySelector('button[data-t="2"]'); if (lb) lb.remove(); } if (lk) { const show = () => { lk.querySelectorAll('button[data-t]').forEach((b) => b.classList.toggle('on', +b.dataset.t === toon)); document.documentElement.classList.toggle('toon-line', toon === 2); document.documentElement.classList.toggle('toon-flat', toon >= 1); document.documentElement.classList.toggle('toon-light', toon >= 1 && !PHONE && dbgPick === 'white'); }; show(); /* 모습 칸: 3D · ILLUST · LINE 중 하나는 늘 켜짐 (형 2026-12-01: 아래 줄 다시 설계) */
  lk.addEventListener('click', (e) => { const b = e.target.closest('button[data-t]'); if (!b) return; e.stopPropagation(); toon = +b.dataset.t || 0; show(); try { localStorage.setItem('alListenToon', String(toon)); } catch (x) {} }); } }
$('views').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && b.dataset.v) setView(b.dataset.v); }); /* 시점 버튼만 */
document.querySelectorAll('#views button[data-v]').forEach((b) => b.classList.toggle('on', b.dataset.v === (view ? (PHONE ? (view === 'phone' ? 'front' : view.replace('ph_', '')) : view) : 'free')));
// 기계 전환 (아이폰 가로, 형 2026-11-29): 상세창 전환 아이콘과 같은 값(atlasDeckMode)을 돌림 · 3D는 아직 LP만 있어서 나머지는 한 줄 안내
if (PHONE && $('dsw')) $('dsw').addEventListener('click', () => { const M = ['lp', 'classic', 'cd', 'tape', 'cover'], N = { lp: 'LP', classic: 'CLASSIC', cd: 'CD', tape: 'Cassette' }; let m = 'lp'; try { m = localStorage.getItem('atlasDeckMode'); } catch (e) {} if (m === 'lp' && model === 'vintage') m = 'classic'; m = M[(M.indexOf(m) + 1) % M.length]; try { localStorage.setItem('atlasDeckMode', m === 'classic' ? 'lp' : m); } catch (e) {}
  if (m === 'lp' || m === 'classic') setModel(m === 'classic' ? 'vintage' : 'modern');
  if (m === 'cover') { try { AP() && AP().postMessage({ alDeckCover: true }, O); } catch (e) {} return; } // 표지: 부모 창이 3D를 닫고 표지를 크게
  if (m === 'lp' || m === 'classic' || m === 'cd' || m === 'tape') setDeck(m === 'classic' ? 'lp' : m); /* LP·CLASSIC·CD는 3D에서 바로 바뀜 (형 2026-11-29) */
  const n = $('dnote'); if (n) { n.textContent = N[m]; n.classList.add('on'); clearTimeout(n.__t); n.__t = setTimeout(() => n.classList.remove('on'), 2600); } });

// 몸체 색 (형 2026-11-28) → 한 색 모드 (형 2026-12-07 '메인 색 하나 고르면 배경·본체·플래터·판·라벨·톤암·버튼·볼륨·아래 단추 줄까지 그 한 색의 명도 단계로만'):
// 원목·다른 색 없음, 색 조합 세트 없앰, 기본 블랙. 옛 몸체 색은 listen.before-mono-1207.js 의 SKINS
const MONO_HEX = { black: '#1a1a1c', white: '#e6e6e3', red: '#d60f1c', orange: '#e0621a', yellow: '#e8b210', green: '#12803c', blue: '#1568dc', navy: '#1c2a5a', pink: '#d02a68' };   /* 메인 화면 바탕색과 같은 색 (형 2026-12-04 대표색) */
const monoOf = (k) => { const hx = MONO_HEX[k] || MONO_HEX.black, n = parseInt(hx.slice(1), 16), R = (n >> 16 & 255) / 255, Gc = (n >> 8 & 255) / 255, B = (n & 255) / 255;
  const mx = Math.max(R, Gc, B), mn = Math.min(R, Gc, B), Lb = (mx + mn) / 2, d = mx - mn, sat = d ? d / (1 - Math.abs(2 * Lb - 1)) : 0;
  const hue = !d ? 0 : mx === R ? ((Gc - B) / d + 6) % 6 : mx === Gc ? (B - R) / d + 2 : (R - Gc) / d + 4;   /* 0~6 */
  const cl = (x) => Math.max(0, Math.min(1, x)), srgb = (L) => { L = cl(L); const c = (1 - Math.abs(2 * L - 1)) * sat, x = c * (1 - Math.abs(hue % 2 - 1)), m0 = L - c / 2, h = Math.floor(hue) % 6;
    const t = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][h]; return t.map((v) => v + m0); };
  const lin = (c) => c.map((v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4))), T = (L) => lin(srgb(L));
  const dark = Lb < 0.15, bgL = dark ? 0.035 : Lb * 0.85, bg = srgb(bgL), bgY = 0.2126 * lin(bg)[0] + 0.7152 * lin(bg)[1] + 0.0722 * lin(bg)[2];
  return { k, hex: hx, body: dark ? T(Lb) : T(Lb).map((v) => v * 0.62), plate: dark ? T(Lb + 0.05) : T(Lb).map((v) => v * 0.95),   /* 조명이 세서 그대로 쓰면 밝게 뜸 — 옛 주황 몸체 값에 맞춤 */ bg, light: bgY > 0.3, floor: T(dark ? 0.15 : bgL * 0.7),
    bar: srgb(dark ? 0.07 : Lb * 0.42),
    rec: dark ? [0, 0, 0, 0] : Lb > 0.8 ? [...T(0.86), 1] : [...T(Lb * 0.6), 1],
    labA: srgb(dark ? 0.08 : Lb * 0.35), labB: srgb(dark ? 0.92 : Math.min(0.95, Lb + 0.38)),
    map: (c) => { const Y = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2], Ls = Y <= 0.0031308 ? Y * 12.92 : 1.055 * Math.pow(Y, 1 / 2.4) - 0.055; return T(Lb * 0.55 + (0.92 - Lb * 0.55) * Math.pow(cl(Ls), 1.2)); },
    glow: (e) => { const g = Math.max(e[0], e[1], e[2]), c = T(0.65), cm = Math.max(c[0], c[1], c[2]) || 1; return c.map((v) => v / cm * g); } }; };
const SKINS = { black: null, white: { body: [0.50, 0.50, 0.49], plate: [0.60, 0.60, 0.585], metal: 0.0, rough: 0.5, coat: 0.35, amb: 0.4 },
  burgundy: { body: [0.045, 0.003, 0.010], plate: [0.085, 0.005, 0.018], metal: 0.0, rough: 0.5, coat: 0.35, amb: 0.4 },
  navy: { body: [0.004, 0.008, 0.024], plate: [0.006, 0.013, 0.040], metal: 0.0, rough: 0.5, coat: 0.35, amb: 0.4 },
  orange: { body: [0.50, 0.048, 0.003], plate: [0.80, 0.082, 0.004], metal: 0.0, rough: 0.5, coat: 0.35, amb: 0.4 },
  walnut: { wood: 'walnut', body: [0.08, 0.04, 0.02], plate: [0.08, 0.04, 0.02], metal: 0.0, rough: 0.45, coat: 0.2, amb: 0.9 }, clear: { body: [0.62, 0.64, 0.67], plate: [0.62, 0.64, 0.67], metal: 0, rough: 0.05, clear: true } /* 형 2026-12-09 투명: 다이렉트 구동 속 보임 */ }; /* 원목 월넛 (형 2026-11-29) */
/* 메인 색 SET (형 2026-12-07 저녁 '색상 칸 맨 앞에 SET 버튼 만들어서 그때 통일'): 기기 색(원목·흰색…)은 그대로, SET에서 색을 고를 때만 전체를 그 한 색 명도 단계로. 기본 = 끔 */
const MONOS = Object.fromEntries(Object.keys(MONO_HEX).map((k) => [k, monoOf(k)]));
/* 색 흐름 모드 (형 2026-12-08 '7가지 색이 자연스럽게 변하는 모드'): 메인 7색을 차례로 천천히 넘어감 — 한 색 8초(3초 머묾 + 5초 넘어감), 한 바퀴 56초. 두 색의 결과 값을 섞어서 어두운 색↔밝은 색 사이도 튀지 않음 */
const CYC = ['red', 'orange', 'green', 'blue', 'navy', 'pink'], CYC_MS = 8000;   /* 형 2026-12-10 '색 자동 변환엔 검은색 빼기' → 6색, 한 바퀴 48초 */
const cycMix = (A, B, f) => { const L = (x, y) => x.map((v, i) => v + (y[i] - v) * f), o = { k: 'cycle', hex: A.hex, light: f < 0.5 ? A.light : B.light, map: (c) => L(A.map(c), B.map(c)), glow: (e) => L(A.glow(e), B.glow(e)) };
  for (const n of ['body', 'plate', 'bg', 'floor', 'bar', 'rec', 'labA', 'labB']) o[n] = L(A[n], B[n]); return o; };
const CYC_T0 = (() => { try { const at = sessionStorage.getItem('apCycAt'); if (at !== null) { sessionStorage.removeItem('apCycAt'); const v = Date.now() - (+at) * CYC_MS; sessionStorage.setItem('apCycT0', String(v)); return v; } /* 첫 화면에서 누른 색부터 (형 12/11) */ let v = +sessionStorage.getItem('apCycT0'); if (!v) { v = Date.now(); sessionStorage.setItem('apCycT0', String(v)); } return v; } catch (e) { return Date.now(); } })(); /* 형 12/11 '시작은 빨강부터': 앱(첫 화면) 연 순간을 빨강 시작으로, 첫 화면·감상실 같은 기준 */
const cycNow = (t) => { const ph = (Math.max(0, t - CYC_T0) / CYC_MS) % CYC.length, i = Math.floor(ph), u = Math.max(0, Math.min(1, (ph - i - 0.375) / 0.625)), f = u * u * (3 - 2 * u); return cycMix(MONOS[CYC[i]], MONOS[CYC[(i + 1) % CYC.length]], f); };
MONOS.cycle = cycNow(Date.now());
let cycCss = 0;
let monoK = (() => { try { let v = localStorage.getItem('alListenMono') || (AP_DEF && localStorage.getItem('alListenMono') === null ? 'cycle' : ''); /* 형 2026-12-11 '이 색상이 디폴트': 아이폰 처음 기본 = Lightning + 색 흐름(무지개). 한 번 고르면 고른 대로 */   /* 형 2026-12-10 '레드 기본 말고 효과만, 색은 메인에서 정한 거': 기본은 Lightning 효과만, 색은 첫 화면에서 고른 색 */ if (v === 'purple') v = 'navy'; /* 보라 → 네이비 (형 2026-12-07) */ return v in MONOS ? v : ''; } catch (e) { return ''; } })();
const DJ_SKINS = { silver: null /* render.js 기본 은색 */, black: { body: [0.010, 0.010, 0.011], plate: [0.022, 0.022, 0.024], metal: 0.15, rough: 0.62, coat: 0.05, amb: 0.3 }, clear: { body: [0.62, 0.64, 0.67], plate: [0.62, 0.64, 0.67], metal: 0, rough: 0.05, clear: true } };   /* LP 3 DJ 색: 기본 무광 검정 (형 2026-12-07 '은색' → 같은 날 '검은색이 많네'), 은색도 고를 수 있음 */
let djFin = (() => { try { const v = localStorage.getItem('alListenDjFin'); return v in DJ_SKINS ? v : 'black'; } catch (e) { return 'black'; } })();
const CP_SKINS = { red: { body: [0.417, 0.003, 0.007], rough: 0.5 }, orange: { body: [0.88, 0.105, 0.0], rough: 0.5 } /* 형 2026-12-09 '주황이 탁함': 더 밝고 선명하게 */, green: { body: [0.004, 0.134, 0.028], rough: 0.5 }, blue: { body: [0.005, 0.086, 0.444], rough: 0.5 }, clear: { body: [0.62, 0.64, 0.67], rough: 0.05, clear: true } /* 형 2026-12-09 '마지막에 투명': 맑은 아크릴 + 속 기계 보임. 빼려면 이것과 CP_DOTS 마지막 단추 지우기 */ };   /* LP 4 색 (형 2026-12-09 '파스텔은 안 어울림, 센 색으로'): 메인 색 빨강·주황·초록·파랑, 한 색 모드와 같은 값. 옛 파스텔 = listen.before-cpstrong-1209.js */
let cpFin = (() => { try { const v = localStorage.getItem('alListenCpFin'); return v in CP_SKINS ? v : 'red'; } catch (e) { return 'red'; } })();
function setCpFin(k) { if (!(k in CP_SKINS)) return; cpFin = k; try { localStorage.setItem('alListenCpFin', k); } catch (e) {} skinDots(); }
function setDjFin(k) { if (!(k in DJ_SKINS)) return; djFin = k; try { localStorage.setItem('alListenDjFin', k); } catch (e) {} skinDots(); }
let skin = (() => { try { const k = localStorage.getItem('alListenSkin'); return k in SKINS && !['burgundy', 'navy', 'orange'].includes(k) ? k : 'black'; } catch (e) { return 'black'; } })();   /* 기기 색은 검정·흰색·나무·스틸만 (형 2026-12-07 '다른 컬러는 메인 색과 헷갈림') — 버건디·네이비·주황 단추는 index.html #skins에서 뺌, 되살리려면 단추와 이 줄 되돌림 */
function setSkin(k) { if (!(k in SKINS)) return; skin = k; try { localStorage.setItem('alListenSkin', k); } catch (e) {} document.querySelectorAll('#skins button').forEach((b) => b.classList.toggle('on', b.dataset.s === k)); monoCss(); }
/* 한 색 모드: 아래 단추 줄·아이폰 칸도 그 색 — 모든 기기 */
/* SET 뒤 사용자가 하나씩 바꾼 부분 (형 2026-12-07 '다른 컬러로 세팅 바꾸면 되고, 맘에 안 들면 또 SET'): 바꾼 부분만 통일에서 빠짐, SET 다시 누르면 비움 */
let monoOv = new Set((() => { try { return (localStorage.getItem('alListenMonoOv') || '').split(',').filter(Boolean); } catch (e) { return []; } })());
const bodyK = () => { let d = ''; try { d = deck; } catch (e) {} return 'body:' + d; };   /* 본체 색은 기기마다 따로 */
const ovAdd = (k) => { if (!monoK || monoOv.has(k)) return; monoOv.add(k); try { localStorage.setItem('alListenMonoOv', [...monoOv].join(',')); } catch (e) {} if (k === 'cdpr') try { cdPrApply(); } catch (e) {} monoCss(); };
const MONO = () => (monoK ? { ...MONOS[monoK], keepBody: monoOv.has(bodyK()), keepDisc: true,   /* 판 색은 SET과 상관없이 고른 색 그대로, 기본 검정 (형 2026-12-07 '색상은 부담') */ keepLabel: true, keepPr: true, keepFace: true }   /* 형 2026-12-07 '중요 부분만(바닥·판 색·기기 색)': 라벨·디스크 인쇄·카세트는 원래 색 */ : null);
const MONOF = () => !!monoK && !monoOv.has(bodyK());   /* 본체까지 통일 중 → 기기 마감은 검정 기준 */
/* 형 2026-12-08: SET 색 목록은 이름 없이 색만 (글자 길이로 줄이 어긋남). 이름은 마우스 올리면 title로 */
const MONO_BTN = '<button type="button" data-monoopen="1" class="monobtn" title="Set one colour for everything">SET</button>';
function setMono(k) { monoK = k in MONOS ? k : ''; try { localStorage.setItem('apBgSet', '1'); } catch (e) {} monoOv = new Set(); try { localStorage.removeItem('alListenMonoOv'); } catch (e) {} try { localStorage.setItem('alListenMono', monoK); if (['red', 'orange', 'green', 'blue', 'navy', 'pink'].includes(monoK)) { localStorage.setItem('alBg', monoK); localStorage.removeItem('apMonoPin'); } else if (monoK === 'cycle') { localStorage.removeItem('alBg'); localStorage.setItem('apMonoPin', '1'); /* 형 12/11: 감상실에서 고른 색 흐름은 첫 화면이 덮지 않게 */ } else localStorage.setItem('apMonoPin', '1'); } catch (e) {} /* 형 12/11 '무지개 골랐는데 다시 들어오면 단색': 감상실에서 고른 색을 첫 화면 색(alBg)에도 맞춤 — 첫 화면에 없는 색(Off·검정)은 apMonoPin으로 첫 화면이 덮지 않게 */ try { cdPrApply(); } catch (e) {} if (typeof skinDots === 'function') skinDots(); else monoCss(); }
function openMonoPop(anchor) { let pop = document.querySelector('.lbpop[data-k=mono]'); if (pop) { pop.remove(); return; }
  pop = document.createElement('div'); pop.className = 'lbpop'; pop.dataset.k = 'mono';
  const CYB = '<button data-mk="cycle" title="Color flow"' + (monoK === 'cycle' ? ' class="on"' : '') + '><i style="background:conic-gradient(' + CYC.map((k) => MONO_HEX[k]).join(',') + ',' + MONO_HEX[CYC[0]] + ')!important"></i></button>'; /* 색 흐름 단추 */
  { const colH = '<button data-mk="" title="Off"' + (monoK || motK ? '' : ' class="on"') + '><i style="--c:transparent"></i></button>' + (PHONE ? CYB : '') /* 형 2026-12-10 '오리지널 색상 살려줘': 아이폰에도 맨 앞 Off(기기 원래 색) 되살림, 그 다음 색 흐름 */ + ['black', 'red', 'orange', 'green', 'blue', 'navy', 'pink'] /* 형 2026-12-10 '알려진 상식처럼 무지개 순서': 빨주초파남, 분홍은 보라 자리 (예전: 검정·네이비·빨강…) */.map((k) => '<button data-mk="' + k + '" title="' + k[0].toUpperCase() + k.slice(1) + '"' + (k === monoK ? ' class="on"' : '') + '><i style="--c:' + MONO_HEX[k] + '"></i></button>').join('') + (PHONE ? '' : CYB) /* 데스크탑: 없음 맨 앞, 색 흐름 맨 끝 */, motH = [/* Analog(금속판 사진) 뺌 (형 2026-12-09) — 다시 켜려면 ['analog', 'Analog'], 위 motK 목록에도 'analog' */ /* Hall(빨간 커튼) 뺌 (형 2026-12-09 '이 배경은 빼줘') — 다시 켜려면 ['hall', 'Hall'], 아래 motK 목록에도 'hall' */ /* Jazz는 뺌: 실물 사진이라 기기 각도와 안 맞음 (형 2026-12-08), 다시 켜려면 여기에 ['jazz', 'Jazz'] */ ['pile', 'Records'] /* 형 2026-12-10 색 살린 뒤 '이걸 맨앞에' */, ['bolt', 'Lightning'] /* 형 2026-12-10 '젤 음악적' */, ['staff', 'Staff'] /* 형 2026-12-10: 오선지 물결 + 음표 춤 */, ['blk', 'Blocks'] /* 형 2026-12-10 '이걸로 일단': 유리 블록 / '앞으로 3칸' */, ['bokeh', 'Bokeh'], /* 형 2026-12-10 '작은 라이트를 지우랬는데 큰 걸 지웠다' → 큰 빛망울 Bokeh 되살리고 작은 불빛 Lights 뺌 — Lights 다시 켜려면 여기에 ['lights', 'Lights'], 넣고 motK 목록에도 'lights' */ /* 형 2026-12-09 Sky(낮→밤) 삭제 — 다시 켜려면 여기에 ['sky', 'Sky'], 아래 motK 목록에도 'sky' */ /* 형 2026-12-10 '요3개 삭제 완전버리지는 말구': Starry night·Ring·Pattern 숨김 — 다시 켜려면 여기에 ['star', 'Starry night'], ['ring', 'Ring'], ['grid', 'Pattern'] 넣고 위 motK 목록에도 'star', 'ring', 'grid' */ /* 형 2026-12-09 Spectrum 숨김(Dot EQ로 대신) — 다시 켜려면 여기에 ['spec', 'Spectrum'], 아래 motK 목록에도 'spec' */ /* 형 2026-12-09 Burst 삭제 — 다시 켜려면 여기에 ['burst', 'Burst'] */ ['parade', 'Parade'] /* 형 2026-12-10 '일단 올려줘': 아리 손그림 기기 + 형 로고 */, ['graf', 'Graffiti'] /* 형 2026-12-10 '넣어': 제미나이 그래피티 색별 층 */, ['gold', 'Gold stars'] /* 형 2026-12-09: 바탕 색상 따라감 / 형 2026-12-10 '별도 4칸 뒤로' */, ['wfall', 'Waterfall'] /* 형 2026-12-10 '하나의 음표는 단순한 점이 아닙니다' 그림: 주파수×시간×세기 3D 그물 / 형 2026-12-10 '검은색으로 오인': 물결 아이콘, 맨 뒤로 */, /* Dot EQ 뺌 (형 2026-12-09 '수직 이퀄라이저 일단 삭제') — 다시 켜려면 ['deq', 'Dot EQ'], 넣고 위 motK 목록에도 'deq' */ /* Ocean 뺌 (형 2026-12-09 '검은 물, 귀신 나올 것 같다') — 다시 켜려면 ['wave', 'Ocean'], 넣고 motK 목록에도 'wave' */ /* Earth 뺌 (형 2026-12-09 '우리랑 안 맞아') — 다시 켜려면 ['earth', 'Earth'], 넣고 위 motK 목록에도 'earth' */ ['mine', 'My photo'] /* 내 사진 (형 2026-12-09): 누르면 사진 고르기 */].filter(([k]) => { let il = false; try { il = toon >= 1; } catch (e) {} return PHONE || il || k === 'sky'; } /* 데스크탑 3D는 Sky만 (형 2026-12-08) */).sort((a, b) => PHONE ? ((b[0] === 'bolt') * 3 + (b[0] === 'graf') * 2 + (b[0] === 'blk')) - ((a[0] === 'bolt') * 3 + (a[0] === 'graf') * 2 + (a[0] === 'blk')) : 0 /* 형 12/11 밤 Blocks는 3번째 → Lightning·Graffiti·Blocks */ /* 형 2026-12-11 '요게 2번째로': 아이폰 Lightning 다음 Graffiti */ /* 형 2026-12-10 '아이폰은 이걸 맨 앞에 기본으로': 아이폰은 Lightning 맨 앞 */).map(([k, n]) => '<button data-mot="' + k + '" title="' + (k === 'mine' ? (window.__t || ((x) => x))(n) : n) + '"' + (motK === k ? ' class="on"' : '') + '><i class="mot-' + k + '"></i></button>').join(''); pop.innerHTML = motH ? motH + '<span class="lbh mbr"></span>' + colH : colH; }   /* 형 2026-12-10: 모션 줄이 앞(위), 색상 줄이 뒤(아래) */ /* 모션 바탕 (형 2026-12-08) — 바닥 없는 화면에선 전부, 데스크탑 3D는 Sky만 */
  document.body.appendChild(pop); try { window.__i18n && window.__i18n.apply(pop); } catch (e) {}
  const r = anchor.getBoundingClientRect(); pop.style.left = Math.max(8, Math.min(innerWidth - pop.offsetWidth - 8, r.left + r.width / 2 - pop.offsetWidth / 2)) + 'px'; pop.style.top = Math.max(8, r.top - pop.offsetHeight - 10) + 'px';
  pop.addEventListener('click', (e) => { const mb = e.target.closest('button[data-mot]'); if (mb) { e.stopPropagation(); const k = mb.dataset.mot; pop.remove(); if (k === 'mine' && motK !== 'mine') { pickMyBg(() => setMotion('mine')); return; } setMotion(motK === k ? '' : k); return; }   /* 내 사진: 누르면 사진 고르기, 켜진 상태에서 누르면 끄기 */ const b = e.target.closest('button[data-mk]'); if (!b) return; e.stopPropagation(); if (!b.dataset.mk || (motK !== 'pile' && motK !== 'bolt' && motK !== 'gold' && motK !== 'parade' && motK !== 'grid' && motK !== 'graf' && motK !== 'blk')) setMotion(''); setMono(b.dataset.mk);   /* 형 2026-12-10 'Off 누르면 다 리셋': Off는 모션까지 끄고 PC처럼 조명 바닥 */ pop.remove(); });   /* 음반 더미는 색을 골라도 그대로 — 그 색을 따라감 (형 2026-12-09) */ /* 색을 고르면 모션은 끔, 같은 모션 다시 누르면 끔 */
  try { popOff(pop, anchor); } catch (e) {} }
function setMotion(k) { motK = k; try { localStorage.setItem('apBgSet', '1'); if (k) localStorage.setItem('apMotion', k); else localStorage.removeItem('apMotion'); } catch (e) {} try { monoCss(); } catch (e) {} }
function monoCss() { let dk = ''; try { dk = deck; } catch (e) { return; } const H = document.documentElement, M = MONO(); H.classList.toggle('mono', !!M); H.classList.toggle('monolight', !!(M && M.light) || (!M && motK === 'burst')); /* Burst 바탕은 밝아서 글자·단추 검정 (형 글 읽기 원칙) */ if (M) H.style.setProperty('--mono-bar', 'rgba(' + M.bar.map((v) => Math.round(v * 255)).join(',') + ',.88)'); }
$('skins').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.monoopen) return openMonoPop(b); if (b.dataset.s || b.dataset.w || b.dataset.p) ovAdd(bodyK());   /* 기기 색을 고르면 본체만 그 색, 나머지는 통일 그대로 */ if (b.dataset.tune) openTunePop(b); else if (b.dataset.lbopen) openLabelPop(b); else if (b.dataset.cartopen) openCartPop(b); else if (b.dataset.vcopen) openVcPop(b); else if (b.dataset.lid) setLpLid(!lpLidOn); else if (b.dataset.w) setVint('w', b.dataset.w); else if (b.dataset.p) setVint('p', b.dataset.p); else if (deck === 'cd') setCdFinish(b.dataset.s); else if (deck === 'dab') setDabFin(b.dataset.s); else if (deck === 'tv') setTvFin(b.dataset.s); else if (T3ON()) setTape3Fin(b.dataset.s); else if (deck === 'tape' || deck === 'radio') setTapeFin(b.dataset.s); else if (model === 'dj') setDjFin(b.dataset.s); else if (model === 'compact') setCpFin(b.dataset.s); else setSkin(b.dataset.s); });
// CD 색은 따로 (형 2026-11-29): 스틸(헤어라인) 기본 · 검정 · 샴페인 — 턴테이블 몸체 색은 CD에 안 씀
const SKIN_HTML = $('skins').innerHTML, CD_DOTS = '<button data-s="steel" title="Silver" style="--c:#c9ccd1"></button><button data-s="black" title="Black" style="--c:#1a1a1c"></button><button data-s="white" title="Matte White" style="--c:#ecebe8"></button>';
const cdFinOf = (m) => { try { const v = localStorage.getItem('alListenCdFin' + m); if (v === 'black' || v === 'steel' || v === 'white') return v; } catch (e) {} return m === 2 ? 'black' : 'steel'; }; /* 형 2026-12-06: CD 색은 모델마다 따로 — 기본 CD1 은색 · CD2 검정 (옛: 둘이 같이 바뀜, 기본 흰색) */
let cdFinish = cdFinOf(cdModel);
let tapeFin = (() => { try { const v = localStorage.getItem('alListenTapeFin'); return v === 'honey' || v === 'grey' ? v : 'walnut';   /* 크림은 뺌 → 월넛 (형 2026-12-07) */ } catch (e) { return 'walnut'; } })(); /* 카세트: 원목 통 + 앞판 색 조합 (형 2026-11-29) */
const TAPE2_DOTS = '<button data-s="walnut" title="Walnut · Wine Gold" style="--c:#c49a7e"></button><button data-s="honey" title="Light Wood · Silver" style="--c:#c9a074"></button><button data-s="grey" title="Black" style="--c:#1a1a1c"></button>'; /* TAPE 2 (형 2026-12-02): 와인 골드를 맨 앞으로, 월넛·실버는 뺌 */
const TAPE_DOTS = '<button data-s="walnut" title="Walnut · Cream" style="--c:#6b4a33"></button><button data-s="honey" title="Light Wood · Ivory" style="--c:#c9a074"></button><button data-s="grey" title="Black" style="--c:#1a1a1c"></button>'; /* 형 12/12 '테이프는 빼자': 투명 단추 숨김 — 그림 코드(render-tape.js CLR)는 남김. 되살리려면 여기에 data-s="clear" 단추를 다시 넣고 아래 두 곳에 'clear' 허용 */   /* 크림 뺌 (형 2026-12-07) */
let tape3Fin = (() => { try { const v = localStorage.getItem('alListenTape3Fin'); return v === 'gold' || v === 'black' ? v : 'blue'; } catch (e) { return 'blue'; } })(); /* TAPE 3: 형 참고 사진 세 색 — 파랑·골드·검정 */
const TAPE3_DOTS = '<button data-s="blue" title="Blue · Silver" style="--c:#2c4470"></button><button data-s="gold" title="Gold" style="--c:#b9a27c"></button><button data-s="black" title="Black" style="--c:#1a1a1c"></button>';
function setTape3Fin(v) { tape3Fin = v === 'gold' || v === 'black' ? v : 'blue'; try { localStorage.setItem('alListenTape3Fin', tape3Fin); } catch (e) {} skinDots(); }
function setTapeFin(v) { tapeFin = v === 'honey' || v === 'grey' || v === 'cream' ? v : 'walnut'; try { localStorage.setItem('alListenTapeFin', tapeFin); } catch (e) {} skinDots(); }
/* 옛 LP 라벨 고르기 (형 2026-12-06): 색 칸 옆에 — 앨범 표지(기본, R2) · 검정·은색 · 파랑·금 · 빨강. 그림은 아리, 이름·마크만 ANALOG/AP */
const LP_LABELS = { 'zoe-violin': { src: 'vinyl/zoe-violin-disc.jpg?v=1', c: [617, 617, 617] } /* LP용: COMPACT DISC 글자 지운 것 */, 'zoe-neon': { src: 'labels/ap-zoe-neon.jpg?v=2', c: [1024, 1024, 1024] }, 'zoe-lotus': { src: 'labels/ap-zoe-lotus.jpg?v=1', c: [952, 952, 952] } /* 형 12/12 제미나이 연꽃 판 */, 'zoe-sax': { src: 'labels/ap-zoe-sax.jpg?v=1', c: [960, 960, 960] } /* 형 12/12 제미나이 색소폰 16명 (마지막 시험) */, /* 착시 판 (형 12/12 'CD 라벨과 LP판에 올려줘'): 아리 바이올린 · 네온 무늬 — 고르면 판이 1초 12번 30°씩 건너뛰며 돎 */ 'kpop-taeguk': { src: 'labels/ap-kpop-taeguk.jpg', c: [627, 627, 612] }, 'kpop-bubble': { src: 'labels/ap-kpop-bubble.jpg', c: [625, 624, 615] }, 'hiphop-star': { src: 'labels/ap-hiphop-star.jpg', c: [627, 627, 612] }, 'hiphop-type': { src: 'labels/ap-hiphop-type.jpg', c: [627, 627, 612] }, 'disco-star': { src: 'labels/ap-disco-star.jpg', c: [624, 623, 613] }, 'disco-heart': { src: 'labels/ap-disco-heart.jpg', c: [627, 627, 612] }, 'electronic-dance': { src: 'labels/ap-electronic-dance.jpg', c: [623, 624, 614] }, black: { src: 'labels/ap-black.jpg', c: [616, 629, 598] }, blue: { src: 'labels/ap-blue.jpg', c: [623, 622, 601] }, red: { src: 'labels/ap-red.jpg', c: [620, 622, 600] }, dg: { src: 'labels/ap-dg.jpg', c: [624, 625, 610] }, impulse: { src: 'labels/ap-impulse.jpg', c: [615, 620, 582] }, bluenote: { src: 'labels/ap-bluenote.jpg', c: [618, 625, 604] }, hmv: { src: 'labels/ap-hmv.jpg', c: [619, 626, 608] }, rca: { src: 'labels/ap-rca.jpg', c: [623, 625, 597] }, verve: { src: 'labels/ap-verve.jpg', c: [627, 627, 605] }, kpop: { src: 'labels/ap-kpop.jpg?v=2', c: [625, 623, 616] }, hiphop: { src: 'labels/ap-hiphop.jpg', c: [622, 625, 610] }, disco: { src: 'labels/ap-disco.jpg', c: [623, 621, 611] }, electronic: { src: 'labels/ap-electronic.jpg', c: [625, 626, 610] } }; /* 형 2026-12-07 범용: 장르 라벨 4종(아리) */ /* 형 2026-12-06: DG 튤립·재즈 둘 추가 (형이 찾은 것) */
const LP_LABEL_LIST = [['cover', 'Album cover', '--c:#555;--lbi:var(--lbcv)'], ['-', 'Genre labels'], ['hiphop-star', 'Hip-hop star', '--c:#111;--lbi:url(labels/ap-hiphop-star-s.jpg)'], ['hiphop-type', 'Hip-hop type', '--c:#e0157a;--lbi:url(labels/ap-hiphop-type-s.jpg)'], ['disco-star', 'Disco shooting star', '--c:#5a1e9a;--lbi:url(labels/ap-disco-star-s.jpg)'], ['disco-heart', 'Disco heart', '--c:#e8202a;--lbi:url(labels/ap-disco-heart-s.jpg)'], /* 형 2026-12-12: K-pop bubble·Electronic white 목록에서 뺌 (LP_LABELS엔 남김) */ ['-', 'Zoetrope'], ['zoe-violin', 'Violinists', '--c:#e4e3df;--lbi:url(labels/ap-zoe-violin-s.jpg)'], ['zoe-sax', 'Saxophonists', '--c:#0a0a0a;--lbi:url(labels/ap-zoe-sax-s.jpg?v=1)'], ['zoe-neon', 'Neon rings', '--c:#050507;--lbi:url(labels/ap-zoe-neon-s.jpg?v=2)'], ['zoe-lotus', 'Lotus', '--c:#0d1218;--lbi:url(labels/ap-zoe-lotus-s.jpg?v=1)'], /* 형 2026-12-07: 장르마다 2개 (기하학=코드 tools/label-geo.swift, 그림=아리). 옛 kpop·hiphop·disco는 목록에서만 뺌, LP_LABELS엔 남김 */ /* 형 2026-12-07: 장르 라벨을 맨 앞, 클래식풍 옛 라벨은 뒤로 */ ['-', 'Vintage labels'], ['black', 'Black and silver', '--c:#111;--lbi:url(labels/ap-black-s.jpg)'], ['dg', 'Yellow tulip', '--c:#f2c400;--lbi:url(labels/ap-dg-s.jpg)'], ['blue', 'Blue and gold', '--c:#1d2a7a;--lbi:url(labels/ap-blue-s.jpg)'], ['red', 'Red', '--c:#c41e1a;--lbi:url(labels/ap-red-s.jpg)'], ['-', 'Jazz'], ['impulse', 'Orange and grey', '--c:#e8551c;--lbi:url(labels/ap-impulse-s.jpg)'], ['bluenote', 'Blue and white', '--c:#1f3f9e;--lbi:url(labels/ap-bluenote-s.jpg)'], ['verve', 'Black and silver T', '--c:#111;--lbi:url(labels/ap-verve-s.jpg)']];   /* 형 2026-12-06: 점 대신 단추 하나 → 위로 펼치는 목록 (재즈 등 늘어날 것) */
const lblStyle = (k) => (LP_LABEL_LIST.find((r) => r[0] === k) || LP_LABEL_LIST[0])[2];
var LID_BTN = (() => { try { return localStorage.getItem('apLidBtn') === '1'; } catch (e) { return false; } })();
let ampDark = 0;
let ampOn = false, ampG = 0, ampT = 0, ampVu = [0, 0];   /* 진공관 앰프 (형 12/12): LP 옆 바닥, 켜면 3초에 걸쳐 관이 데워짐 */
let ampD = 0, ampDT = 0;   /* 무드 (형 12/12 '불이 완전 꺼진 느낌에서 불 들어오는'): 앰프 켜면 방 불이 1.2초에 꺼지고, 그다음 관이 3초에 데워짐 — 끄면 관 식고 불 다시 켜짐 */
function ampMood(on) { const t = performance.now(), dt = ampDT ? Math.min(0.1, (t - ampDT) / 1000) : 0; ampDT = t; ampD = on ? Math.min(1, ampD + dt / 1.2) : (ampG > 0.02 ? ampD : Math.max(0, ampD - dt / 0.9));
  const el = document.getElementById('mood'); if (el) el.style.opacity = (ampD * ampD * (3 - 2 * ampD) * 0.97).toFixed(3); return ampD * ampD * (3 - 2 * ampD) * 0.90; }
let lampOn = (() => { try { return localStorage.getItem('apLamp') !== '0'; } catch (e) { return true; } })(), lampV = lampOn ? 1 : 0;   /* 형 12/12 '스탠드 위 버튼으로 켜고 끄기' */
let lampG = 0;
/* 스탠드 빛 색 (형 12/12 '조명 색상 바꾸는 것도 튜닝에 — 기본은 주황, 흰색, 스마트 조명 = 아이폰 메인 색'): 메인 색과 같은 이름·순서, 빛이 없는 검정만 뺌
   l 주변에 비치는 빛 · b 전구 · s 갓 천 · e 갓이 빛나는 색 */
const LAMPC = { orange: { l: [1.0, 0.42, 0.10], b: [2.6, 1.4, 0.45], s: [0.16, 0.07, 0.025], e: [0.42, 0.12, 0.012] }, white: { l: [0.84, 0.76, 0.66], b: [2.6, 2.4, 2.1], s: [0.15, 0.14, 0.125], e: [0.50, 0.455, 0.385] },
  red: { l: [1.25, 0.055, 0.035], b: [2.6, 0.30, 0.20], s: [0.14, 0.018, 0.018], e: [0.46, 0.010, 0.012] }, green: { l: [0.10, 0.86, 0.22], b: [0.5, 2.4, 0.7], s: [0.015, 0.11, 0.035], e: [0.008, 0.23, 0.050] },
  blue: { l: [0.09, 0.42, 1.45], b: [0.5, 1.2, 2.8], s: [0.015, 0.05, 0.15], e: [0.010, 0.115, 0.56] }, navy: { l: [0.10, 0.15, 0.95], b: [0.4, 0.5, 2.0], s: [0.010, 0.016, 0.08], e: [0.014, 0.026, 0.19] }, pink: { l: [1.15, 0.12, 0.40], b: [2.6, 0.6, 1.2], s: [0.14, 0.025, 0.055], e: [0.50, 0.022, 0.11] } };
let lampC = (() => { try { const v = localStorage.getItem('apLampC'); return LAMPC[v] || v === 'smart' ? v : 'orange'; } catch (e) { return 'orange'; } })(), lampCv = null;
/* 스마트 조명 (형 12/12 '맨 위에 스마트조명, 색상이 계속 변하게'): 색상환에서 이웃한 차례로 돌아 중간 색이 탁해지지 않음. 한 색에 12초 = 6초 머물고 6초 동안 천천히 넘어감, 한 바퀴 72초 */
const SMART = ['orange', 'red', 'pink', 'navy', 'blue', 'green'], SMART_S = 12; let smartT0 = performance.now();
function smartCol() { const t = (performance.now() - smartT0) / 1000 / SMART_S, i = Math.floor(t), f = Math.max(0, (t - i) * 2 - 1), k = f * f * (3 - 2 * f), A = LAMPC[SMART[i % SMART.length]], B = LAMPC[SMART[(i + 1) % SMART.length]], o = {}; for (const q in A) o[q] = A[q].map((v, j) => v + (B[q][j] - v) * k); return o; }
function lampCol() { const T = lampC === 'smart' ? smartCol() : LAMPC[lampC]; if (!lampCv) lampCv = { l: T.l.slice(), b: T.b.slice(), s: T.s.slice(), e: T.e.slice() }; for (const k in T) lampCv[k] = lampCv[k].map((v, i) => v + (T[k][i] - v) * 0.12); return lampCv; }   /* 색이 부드럽게 넘어감 */
/* 스탠드 밝기 (형 12/12 '빛 밝기조절도, 아래위 슬라이드바로'): 막대 자리 0.15~1 → 밝기는 제곱(눈에 고르게), 처음 자리 0.75 = 예전 밝기 그대로, 끝까지 올리면 1.6배 */
const LAMPB0 = 0.75; let lampB = (() => { try { const v = parseFloat(localStorage.getItem('apLampB')); return v >= 0.15 && v <= 1 ? v : LAMPB0; } catch (e) { return LAMPB0; } })(), lampBv = null;
const lampBK = () => { const t = Math.pow(lampB / LAMPB0, 2) * (lampB > LAMPB0 ? 0.9 : 1) + (lampB > LAMPB0 ? 0.1 : 0); lampBv = lampBv == null ? t : lampBv + (t - lampBv) * 0.25; return lampBv; };
function lampSlider(pop) { const s = document.createElement('div'); s.className = 'lsl'; s.tabIndex = 0; s.title = 'Brightness'; s.setAttribute('role', 'slider'); s.setAttribute('aria-orientation', 'vertical'); s.setAttribute('aria-valuemin', '0'); s.setAttribute('aria-valuemax', '100'); s.innerHTML = '<b><u></u></b>';
  const put = (v) => { lampB = Math.max(0.15, Math.min(1, v)); const p = Math.round((lampB - 0.15) / 0.85 * 100); s.style.setProperty('--v', p + '%'); s.setAttribute('aria-valuenow', p); }, keep = () => { try { localStorage.setItem('apLampB', lampB.toFixed(3)); localStorage.setItem('apLamp', '1'); } catch (er) {} };
  const at = (e) => { const r = s.querySelector('b').getBoundingClientRect(); lampOn = true; put(0.15 + 0.85 * (r.bottom - e.clientY) / r.height); }; let dn = false;
  s.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); dn = true; try { s.setPointerCapture(e.pointerId); } catch (er) {} at(e); }); s.addEventListener('pointermove', (e) => { if (dn) at(e); }); for (const n of ['pointerup', 'pointercancel']) s.addEventListener(n, () => { if (dn) { dn = false; keep(); } });
  s.addEventListener('click', (e) => e.stopPropagation()); s.addEventListener('keydown', (e) => { const d = { ArrowUp: 0.05, ArrowRight: 0.05, ArrowDown: -0.05, ArrowLeft: -0.05 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); lampOn = true; put(lampB + d); keep(); });
  put(lampB); pop.appendChild(s); }
function openLampPop(anchor) { let pop = $('lbpop'); if (pop) { pop.remove(); if (pop.dataset.k === 'lamp') return; }
  pop = document.createElement('div'); pop.id = 'lbpop'; pop.className = 'lbpop'; pop.dataset.k = 'lamp';
  pop.innerHTML = '<div class="lcs"><button type="button" data-lc="smart" title="Smart light" class="' + (lampC === 'smart' ? 'on' : '') + '"><i style="background:conic-gradient(' + SMART.concat('orange').map((k) => MONO_HEX[k]).join(',') + ')"></i></button>' + Object.keys(LAMPC).map((k) => '<button type="button" data-lc="' + k + '" title="' + k[0].toUpperCase() + k.slice(1) + '" class="' + (k === lampC ? 'on' : '') + '"><i style="background:' + (k === 'white' ? '#fff' : MONO_HEX[k]) + '"></i></button>').join('') + '</div>'; lampSlider(pop);
  document.body.appendChild(pop); popOff(pop, anchor); try { window.__i18n && window.__i18n.apply(pop); } catch (e) {}
  const a = anchor.getBoundingClientRect(), w = pop.offsetWidth; pop.style.left = Math.round(Math.max(8, Math.min(innerWidth - w - 8, a.left + a.width / 2 - w / 2))) + 'px'; pop.style.bottom = Math.round(innerHeight - a.top + 10) + 'px';
  pop.addEventListener('click', (e) => { const b = e.target.closest('[data-lc]'); if (!b) return; e.stopPropagation(); lampC = b.dataset.lc; if (lampC === 'smart') smartT0 = performance.now() - SMART_S * 400; lampOn = true; try { localStorage.setItem('apLampC', lampC); localStorage.setItem('apLamp', '1'); } catch (er) {} pop.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); }); }   /* 골라도 안 닫힘: 방 분위기를 보며 이것저것 — 바깥을 누르면 닫힘 */
function lampK() { lampV += ((lampOn ? 1 : 0) - lampV) * 0.18; if (ampOn) lampG = Math.max(lampG, ampG * ampG * (3 - 2 * ampG)); else if (ampG <= 0) lampG = 0; return lampV * lampG * lampBK(); }   /* 형 12/12 '켜지는 것만 연동': 관이 데워지는 속도로 같이 켜짐. 끄는 건 따로 — 스탠드 단추는 스탠드만 끄고 진공관·음악은 그대로 */
canvas.addEventListener('pointerdown', (e) => { window.__lampD = [e.clientX, e.clientY]; });
canvas.addEventListener('pointerup', (e) => { const d = window.__lampD, B = renderer.lampBtn; if (!d || !B || !ampOn || !moodDeck() || Math.hypot(e.clientX - d[0], e.clientY - d[1]) > 6) return;
  const a = cdToScreen(B), b = cdToScreen([B[0] + 0.012, B[1], B[2]]); if (!a || !b) return; const rr = Math.max(14, Math.hypot(b[0] - a[0], b[1] - a[1]) * 1.6);
  if (Math.hypot(e.clientX - a[0], e.clientY - a[1]) > rr) return; lampOn = !lampOn; try { localStorage.setItem('apLamp', lampOn ? '1' : '0'); } catch (er) {} });   /* 위 버튼을 누르면 켜고 끔 */
let moodWarm = (() => { try { return sessionStorage.getItem('apMoodWarm') === '1'; } catch (e) { return false; } })();
const moodWarmSet = () => { if (moodWarm) return; moodWarm = true; try { sessionStorage.setItem('apMoodWarm', '1'); } catch (e) {} };   /* 형 12/12 '처음 들어갔을 때만 켜지고 그 이후로 다시 켜지는 효과는 없애줘': 한 번 켜진 뒤엔 기기를 옮기거나 페이지가 바뀌어도 처음부터 켜져 있음 (창을 새로 열면 다시 한 번) */
function moodOff() {   /* 형 12/12 'CD랑 테이프는 난리났네': 무드는 LP만. 다른 기기로 가는 순간 어둠·관 불빛·빛무리·곡목 숨김을 모두 끔 (같은 그리기 도구를 써서 LP 값이 남아 있었음) */
  if (ampD <= 0 && ampG <= 0 && !renderer.ampSpots && !document.documentElement.classList.contains('ampon')) return;
  if (ampG > 0) moodWarmSet();
  ampG = ampT = ampD = ampDT = ampDark = lampG = 0; document.documentElement.classList.remove('ampon'); if (renderer.moodOff) renderer.moodOff();
  const m = document.getElementById('mood'), g = document.getElementById('ampglow'); if (m) m.style.opacity = '0'; if (g) g.style.display = 'none'; }
const moodDeck = () => deck === 'lp' || deck === 'cd' || (deck === 'tape' && tapeModel !== 3);   /* 무드 방이 있는 기기 — TAPE 3(숨김)만 빠짐 */
const moodSt = () => { const amp = ampSt(), k = deck === 'tape' || (deck === 'cd' && cdModel === 3) ? 0.86 : 1; return { amp, dark: ampDark * k, lamp: lampK() / k, lampC: lampCol() }; };   /* TAPE는 진공관 불빛이 없어 앞면이 너무 어두움 → 방을 조금 덜 끔, 스탠드 밝기는 그대로 */
const roomK = (k) => jkFloor() && moodDeck() ? 1.22 : k;   /* 무드에선 모든 기기를 LP와 같은 거리에서 봄 → 앰프·스피커·스탠드 크기가 기기를 바꿔도 같음 (형 12/12 '스케일도 맞춰야') */
function ampBloom() {   /* 번지는 빛 (형 12/12 'LED 번지는 느낌'): 관 속 뜨거운 자리를 화면에 맞춰 부드러운 주황 빛무리로 */
  let box = document.getElementById('ampglow'); const S = renderer.ampSpots, g = ampG * ampG * (3 - 2 * ampG);
  if (!S || g < 0.01 || !ampOn) { if (box) box.style.display = 'none'; return; }
  if (!box) { box = document.createElement('div'); box.id = 'ampglow'; const c = document.getElementById('c'); c.after(box); }
  box.style.display = ''; while (box.children.length < S.length) box.appendChild(document.createElement('i'));
  S.forEach((q, k) => { const el = box.children[k], a = cdToScreen(q.p), b = cdToScreen([q.p[0] + q.r, q.p[1], q.p[2]]); if (!a || !b) { el.style.display = 'none'; return; }
    const sv = ampSeen(q.p, q.r); el._v = el._v == null ? sv : el._v + (sv - el._v) * 0.3;   /* 형 12/12 '빛이 통과해': 덮개(트랜스) 뒤로 가려진 만큼 빛무리도 가림 */
    const d = Math.max(8, Math.hypot(b[0] - a[0], b[1] - a[1]) * 7.5); el.style.display = ''; el.style.width = el.style.height = d.toFixed(1) + 'px'; el.style.transform = 'translate(' + (a[0] - d / 2).toFixed(1) + 'px,' + (a[1] - d / 2).toFixed(1) + 'px)'; el.style.opacity = (g * q.k * el._v * el._v).toFixed(3); }); }
const AMP_BOX = [[-0.117, 0.019, 0.067, 0.117, 0.171, 0.181], [-0.130, -0.180, 0.0, 0.130, 0.180, 0.066]];   /* 앰프 안 가리개: 트랜스 덮개 · 몸통 (앰프 자리 기준) */
function ampSeen(P, r) {   /* 눈 → 빛 자리 사이를 덮개가 막는 비율 (빛 자리 둘레 9점) */
  const A = renderer._ampM, E = renderer.cam && renderer.cam.eye; if (!A || !E) return 1;
  const loc = (q) => { const d = [q[0] - A[12], q[1] - A[13], q[2] - A[14]]; return [A[0] * d[0] + A[1] * d[1] + A[2] * d[2], A[4] * d[0] + A[5] * d[1] + A[6] * d[2], A[8] * d[0] + A[9] * d[1] + A[10] * d[2]]; };
  const e = loc(E), c = loc(P); let n = 0, k = 0;
  const OB = AMP_BOX.concat((renderer._occ || []).concat(renderer._deckB ? [renderer._deckB] : []) /* 형 12/12 '여기 조명 오류': LP·CD 몸통도 빛무리를 가림 */.map((b) => [b[0] - A[12], b[1] - A[13], b[2] - A[14], b[3] - A[12], b[4] - A[13], b[5] - A[14]]));   /* 형 12/12 '스피커에 불빛 통과': 스피커·스탠드 갓도 가림 */
  for (const ox of [-1.6, 0, 1.6]) for (const oz of [-1.6, 0, 1.6]) { const p = [c[0] + ox * r, c[1], c[2] + oz * r], dv = [p[0] - e[0], p[1] - e[1], p[2] - e[2]]; let hit = false;
    for (const B of OB) { let t0 = 0, t1 = 0.995; for (let i = 0; i < 3 && t0 <= t1; i++) { if (Math.abs(dv[i]) < 1e-9) { if (e[i] < B[i] || e[i] > B[i + 3]) t0 = 2; continue; } let ta = (B[i] - e[i]) / dv[i], tb = (B[i + 3] - e[i]) / dv[i]; if (ta > tb) [ta, tb] = [tb, ta]; t0 = Math.max(t0, ta); t1 = Math.min(t1, tb); } if (t0 <= t1) { hit = true; break; } }
    n++; if (!hit) k++; }
  return k / n; }
function ampSt() { const on = ampOn = moodDeck() && jkFloor();   /* 형 12/12 '진공관 단추는 빼고 두 번째 자리에', 'CD까지는 같이, TAPE는 스탠드·스피커만':  튜닝 첫 단추가 기본 ↔ 무드(재킷 바닥 + 앰프·스피커·스탠드). 재킷만 바닥인 중간 화면은 없음 */ document.documentElement.classList.toggle('ampon', on); if (on && moodWarm && ampG < 1) { ampD = ampG = lampG = 1; lampV = lampOn ? 1 : 0; } else if (on && ampG >= 1) moodWarmSet(); ampDark = ampMood(on); if (!on) { ampG = Math.max(0, ampG - (ampT ? Math.min(0.1, (performance.now() - ampT) / 1000) : 0) / 0.8); ampT = ampG > 0 ? performance.now() : 0; return ampG > 0 && moodDeck() && !PHONE ? { g: ampG * ampG * (3 - 2 * ampG), vu: [0, 0], vol: 0.5 } : null; } const t = performance.now(), dt = ampT ? Math.min(0.1, (t - ampT) / 1000) : 0; ampT = t; if (ampD > 0.75) ampG = Math.min(1, ampG + dt / 3);
  const lv = vuLv(), toU = (r) => { const db = 20 * Math.log10(Math.max(1e-5, r)) + 22, P = [[-20, 0], [-10, 0.22], [-7, 0.34], [-5, 0.45], [-3, 0.57], [0, 0.72], [1, 0.8], [3, 1]]; if (db <= -20) return 0; for (let i = 1; i < P.length; i++) if (db <= P[i][0]) return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * (db - P[i - 1][0]) / (P[i][0] - P[i - 1][0]); return 1.04; };
  const tg = lv ? [toU(lv[0]), toU(lv[1])] : [0, 0], k = Math.min(1, dt / 0.3); ampVu = ampVu.map((v, i) => v + (tg[i] - v) * k);   /* VU: 테이프 2와 같은 방식 — 스트리밍은 소리를 못 재서 바늘은 쉼 (형 12/07 결정) */
  let vv = 0.5; try { vv = typeof vol === 'number' ? vol : 0.5; } catch (e) {} return { g: ampG * ampG * (3 - 2 * ampG), vu: ampVu, vol: vv }; }
const LBL_BTNS = '<button data-vcopen="1" title="Record colour"></button><button data-lbopen="1" title="Label" style="--c:#555;--lbi:var(--lbcv)"></button><button data-cartopen="1" title="Cartridge"></button>'   /* 순서 (형 2026-12-06): 판 색 → 라벨 → 카트리지 */ + (LID_BTN ? '<button data-lid="1" title="Dust cover"></button>' : '');   /* 진공관 단추는 뺌 (형 12/12) */
const LBL_DOTS = ''   /* 형 2026-12-07: 아이폰도 색 줄엔 색만 — 꾸미기는 튜닝 칸으로 */;   /* 형 2026-12-06: 데스크탑은 아래 줄 '튜닝' 칸으로 옮김 (재킷·라벨·카트리지·판 색깔), 아이폰은 색상 칸 그대로 — 다시 켜기: localStorage apLidBtn='1' (덮개) */
/* 목록이 길면 아래 화살표 (형 2026-12-06): 더 있다는 표시, 누르면 한 화면 내려감, 끝까지 내리면 사라짐 */
/* 고르기 창: 창 밖을 누르면 닫힘 (형 2026-12-07 아이폰: 판 색 창은 아래 단추로만 닫혔음) — 여는 단추를 누르면 그 단추가 알아서 닫음 */
function popOff(pop, anchor) { setTimeout(() => { const off = (e) => { if (!pop.isConnected) { removeEventListener('pointerdown', off, true); return; } if (!pop.contains(e.target) && !(anchor && anchor.contains(e.target))) { pop.remove(); removeEventListener('pointerdown', off, true); } }; addEventListener('pointerdown', off, true); }, 0); }
function lbMore(pop) { const fit = () => { try { const r = pop.getBoundingClientRect(); if (pop.style.bottom && r.top < 8) { pop.style.boxSizing = 'border-box'; pop.style.maxHeight = Math.max(80, r.bottom - 8) + 'px'; } } catch (e) {} }; fit(); /* 형 2026-12-11 '가로형에서 맨 위 음반 선택을 할 수 없어': 위로 여는 창이 화면 위로 잘리면 높이를 화면 안으로 줄이고 안에서 스크롤 */ requestAnimationFrame(() => { fit(); if (pop.scrollHeight <= pop.clientHeight + 4) return; const m = document.createElement('button'); m.type = 'button'; m.className = 'lbmore'; m.setAttribute('aria-label', 'More');
  m.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9.5l6 6 6-6"/></svg>'; pop.appendChild(m);
  const upd = () => m.classList.toggle('end', pop.scrollTop + pop.clientHeight >= pop.scrollHeight - 6); pop.addEventListener('scroll', upd, { passive: true }); upd();
  m.addEventListener('click', (e) => { e.stopPropagation(); pop.scrollBy({ top: pop.clientHeight * 0.8, behavior: 'smooth' }); }); }); }
function openLabelPop(anchor) { let pop = $('lbpop'); if (pop) { pop.remove(); if (pop.dataset.k !== 'cart') return; }
  pop = document.createElement('div'); pop.id = 'lbpop'; pop.className = 'lbpop';
  pop.innerHTML = LP_LABEL_LIST.map((r) => r[0] === '-' ? '<div class="lbh"></div>' : '<button type="button" data-lbk="' + r[0] + '" aria-label="' + r[1] + '" class="' + (r[0] === lpLabel ? 'on' : '') + '"><i style="' + r[2] + '"></i></button>').join(''); /* 형 2026-12-06: 글 없이 라벨 그림만 (이름은 상표 문제) */
  document.body.appendChild(pop); try { window.__i18n && window.__i18n.apply(pop); } catch (e) {} lbMore(pop);
  const a = anchor.getBoundingClientRect(), w = pop.offsetWidth; pop.style.left = Math.round(Math.max(8, Math.min(innerWidth - w - 8, a.left + a.width / 2 - w / 2))) + 'px'; pop.style.bottom = Math.round(innerHeight - a.top + 10) + 'px';
  pop.addEventListener('click', (e) => { const b = e.target.closest('[data-lbk]'); if (!b) return; e.stopPropagation(); setLpLabel(b.dataset.lbk); pop.remove(); });
  setTimeout(() => { const off = (e) => { if (!pop.contains(e.target)) { pop.remove(); removeEventListener('pointerdown', off, true); } }; addEventListener('pointerdown', off, true); }, 0); }
let lpLabel = (() => { try { const v = localStorage.getItem('alListenLpLabel'); return LP_LABEL_LIST.some((r) => r[0] === v) ? v : 'cover'; } catch (e) { return 'cover'; } })();
const lblImg = {};
function setLpLabel(v) { lpLabel = v in LP_LABELS ? v : 'cover'; try { localStorage.setItem('alListenLpLabel', lpLabel); } catch (e) {} if (typeof skinDots === 'function') skinDots();
  const k = lpLabel, L = LP_LABELS[k], go = () => { if (k !== lpLabel) return; setNoSide(k.startsWith('zoe-') || lpVc.startsWith('zoe-')); zoeSide.z = undefined; setVintage(L ? { k, img: lblImg[k], c: L.c } : null); try { renderer.setLabel(['']); } catch (e) {} };
  if (!L || (lblImg[k] && lblImg[k].complete)) return go();
  const im = new Image(); im.onload = () => { lblImg[k] = im; go(); }; im.src = L.src; }
/* 카트리지 고르기 (형 2026-12-06): 라벨 단추 옆, 누르면 위로 목록 — 기본 · 검정+은색 솔 · 회색 각진 · 빨강 · 나무+금. 이름·로고 없음 */
const CART_SVG = { blue: ['#0d2a8a', '#2b2b30'], bullet: ['#141416', '#c9973e'], orig: ['#2a2a2c', '#d2691e', '#2a2a2c'], v15: ['#151517', '#b9bbbf', '#3a3a3c'], dl103: ['#8b8d90', '#18181a', '#8b8d90'], red: ['#c0221c', '#a81c17', '#c0221c'], koetsu: ['#6b3216', '#c9a14a', '#d4af55'] };
const cartSvg = (k) => { const c = CART_SVG[k] || CART_SVG.orig; if (k === 'blue') return '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="5" y="11" width="38" height="4" rx="1.5" fill="#d9d9dc"/><rect x="8" y="15" width="32" height="6" fill="#2b2b30"/><path d="M9 21 H40 L36 34 H18 Z" fill="#1f4fd8"/><path d="M33 34 L39 39" stroke="#cfd0d3" stroke-width="1.2"/></svg>'; if (k === 'bullet') return '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="5" y="11" width="38" height="4" rx="1.5" fill="#d9d9dc"/><rect x="9" y="15" width="28" height="3" rx="1" fill="#3a3a3e"/><path d="M8 18 H34 L41 29 Q41 32 38 32 H8 Z" fill="#2a2a2e"/><rect x="5" y="21" width="3" height="1.6" fill="#c9973e"/><rect x="5" y="26" width="3" height="1.6" fill="#c9973e"/><path d="M38 32 L42 37" stroke="#cfd0d3" stroke-width="1.2"/></svg>'; return '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="5" y="11" width="38" height="4" rx="1.5" fill="#d9d9dc"/>' + (k === 'koetsu' ? '<rect x="11" y="15" width="26" height="2.5" fill="' + c[1] + '"/>' : '') + (k === 'dl103' ? '<rect x="15" y="15" width="12" height="3" fill="' + c[0] + '"/>' : '') + '<rect x="' + (k === 'koetsu' ? 12 : 9) + '" y="' + (k === 'koetsu' ? 17.5 : 15) + '" width="' + (k === 'koetsu' ? 24 : 30) + '" height="' + (k === 'koetsu' ? 13 : 15) + '" rx="' + (k === 'red' ? 5 : 1.5) + '" fill="' + c[0] + '"/><rect x="' + (k === 'koetsu' ? 26 : 22) + '" y="' + (k === 'koetsu' ? 30.5 : 30) + '" width="' + (k === 'koetsu' ? 7 : 16) + '" height="5" rx="1.5" fill="' + c[1] + '"/>' + (k === 'v15' ? '<rect x="39" y="29" width="2.4" height="10" fill="' + c[2] + '"/>' : '') + '<path d="M33 35 L39 39" stroke="#cfd0d3" stroke-width="1.2"/></svg>'; };
const CART_LIST = [['orig', 'Standard'], ['blue', 'Blue'], ['bullet', 'Black tapered']]; /* 형 2026-12-10 '팁이 너무 네모': 회색·나무 대신 비스듬히 깎인 파랑, 앞이 가늘어지는 검정 */ /* 형 2026-12-10 '팁은 노랑 회색 나무': 3개만. 빠진 것 되살리려면 ['v15', 'Black with brush'], ['red', 'Red'] 다시 넣기 (그림 CART_SVG는 남아 있음) */
let lpCart = (() => { try { const v = localStorage.getItem('alListenLpCart'); return CART_LIST.some((r) => r[0] === v) ? v : 'orig'; } catch (e) { return 'orig'; } })();
let lpStab = (() => { try { const v = localStorage.getItem('alListenLpStab'); return ['std', 'black', 'wood'].includes(v) ? v : ''; } catch (e) { return ''; } })(); /* 형 2026-12-10 'LP에도 스테빌라이저': 팁과 따로 고름, 없음이 기본 */
const LP_STAB_LIST = [['std', 'Silver'], ['black', 'Black cone'], ['wood', 'Ebony top']]; /* 형 2026-12-10 사진 3종 */
const lpStabSvg = (k) => k === 'black' ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18.5h18v-1.6l-4.5-3.2-.6-3.2h-7.8l-.6 3.2L3 16.9z" fill="#2a2a2e"/><rect x="7.2" y="6.2" width="9.6" height="4.3" rx="1" fill="#2a2a2e"/><ellipse cx="12" cy="6.3" rx="4.8" ry="1.1" fill="#3a3a40"/><ellipse cx="12" cy="6.3" rx="2.2" ry=".6" fill="#3a6fd8"/></svg>'
  : k === 'wood' ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 18.5h14v-2.4l-2.6-3.6 2.6-3.6V6.6H5v2.3l2.6 3.6L5 16.1z" fill="#2a2a2e"/><ellipse cx="12" cy="6.6" rx="6" ry="1.4" fill="#5a2a14"/></svg>'
  : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 18.5h19v-1.4l-2.5-1.4H5l-2.5 1.4z" fill="#c9cbcf"/><rect x="5" y="6" width="14" height="9.7" fill="#c9cbcf"/><path d="M5 9h14M5 11.2h14M5 13.4h14" stroke="#7d7f84" stroke-width=".7"/><ellipse cx="12" cy="6" rx="7" ry="1.4" fill="#e2e3e6"/><ellipse cx="12" cy="6" rx="3.2" ry=".7" fill="#8fd23a"/></svg>';
function setLpStab(v) { lpStab = v === lpStab ? '' : v; try { localStorage.setItem('alListenLpStab', lpStab); } catch (e) {} }
function setLpCart(v) { lpCart = v in CART_SVG ? v : 'orig'; try { localStorage.setItem('alListenLpCart', lpCart); } catch (e) {} if (typeof skinDots === 'function') skinDots(); }
/* 먼지 덮개 (형 2026-12-06): 켜면 닫힌 채로 — 톤암을 잡거나 판을 누르면 저절로 먼저 열림, 덮개를 누르면 열고 닫음 */
const LID_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="#fff" stroke-width="1.4"><rect x="3" y="14" width="18" height="5" rx="1"/><path d="M4 14V7.5h16V14" stroke-opacity=".55"/><circle cx="10" cy="14" r="0.01"/></svg>';
let lpLidOn = (() => { try { return LID_BTN && localStorage.getItem('alListenLid') === '1'; } catch (e) { return false; } })(), lidOpen = false, lidA = 0;
function setLpLid(v) { lpLidOn = !!v; lidOpen = false; lidA = 0; try { localStorage.setItem('alListenLid', lpLidOn ? '1' : '0'); } catch (e) {} if (typeof skinDots === 'function') skinDots(); }
const lidOnNow = () => lpLidOn || model === 'compact'; /* LP 4는 덮개가 기본 (형 2026-12-09 'LP 4만 뚜껑 켜기'). 끄려면 이 줄의 || model === 'compact' 를 지움 */
function lidTick() { if (!lidOnNow() || deck !== 'lp') return -1; lidA += ((lidOpen ? 1 : 0) - lidA) * 0.10; if (Math.abs((lidOpen ? 1 : 0) - lidA) < 0.002) lidA = lidOpen ? 1 : 0; return lidA; }
function lidAt(x, y) { if (!lidOnNow() || deck !== 'lp' || !renderer.lidQuad) return false; const fs = renderer.lidQuad(); if (!fs) return false; return fs.some((f) => { const q = f.map(cdToScreen); return q.every(Boolean) && inQuad(x, y, q); }); }
window.__lid = () => ({ lpLidOn, lidOpen, lidA, q: renderer.lidQuad && renderer.lidQuad() && renderer.lidQuad().map((f) => f.map(cdToScreen)) });   /* 점검용 */
function lidSet(o) { if (lidOpen === o) return; lidOpen = o; try { snd(o ? 'lidOpen' : 'lidClose'); } catch (e) {} }
/* 보기 두 타입 (형 2026-12-06): 1 = 지금처럼(왼쪽 표지·오른쪽 곡목) / 2 = 재킷을 3D 바닥에 — 옆 글은 빼고 곡 정보는 아래 버튼 줄 위에. 데스크탑 LP만 */
let lpJk = (() => { try { if (localStorage.getItem('alListenAmp') === '1') localStorage.setItem('alListenJk', '1'); localStorage.removeItem('alListenAmp');   /* 옛 진공관 단추를 켜 뒀던 사람은 무드로 이어 줌 */ return localStorage.getItem('alListenJk') === '1'; } catch (e) { return false; } })();
const jkFloor = () => lpJk && (deck === 'lp' || deck === 'cd' || (deck === 'tape' && tapeModel !== 3)) && !PHONE && !toon;   /* 테이프 2도 카세트 케이스를 바닥에 (형 2026-12-07) */   /* CD도 케이스를 바닥에 (형 2026-12-06) */   /* 일러스트·선에선 바닥 재킷 없이 기본 화면 (형 2026-12-06) */
const JK_UP = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="6.5" width="11" height="11"/></svg>', JK_FLOOR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.2 9h7.6l3.2 6.2H5z"/></svg>';   /* 형 2026-12-06 그림대로: 네모 / 사다리꼴 */
{ const col = document.getElementById('skins'), host = col && col.closest('.isl'); if (host && !PHONE) {   /* '튜닝' 칸 (형 2026-12-06): 재킷 바닥 · 라벨 · 카트리지 · 판 색깔을 한 줄에 — LP에서만 보임 */
    const isl = document.createElement('span'); isl.className = 'isl'; isl.id = 'tune'; isl.dataset.lab = 'Tuning';
    isl.innerHTML = '<button type="button" data-jk="1" title="Album jacket on the floor" class="v-jk"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 17.5l6-6.5h12l-6 6.5z"/><path d="M3 20.5h12"/></svg></button><button type="button" data-lampopen="1" title="Lamp colour" style="display:none"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3.5h8v10H8z"/><path d="M12 13.5v5.5"/><path d="M8 19.5h8"/></svg></button><span class="skins tskins tlp">' + LBL_BTNS + '</span><span class="skins tskins tcd"><button type="button" data-cdpropen="1" title="Disc print"></button><button type="button" data-caseopen="1" title="CD case"></button><button type="button" data-stabopen="1" title="Stabilizer"></button></span><span class="skins tskins ttp"><button type="button" data-tlopen="1" title="Label"></button><button type="button" data-tsopen="1" title="Shell colour"></button></span>'; /* 테이프 튜닝 (형 2026-12-07) */   /* CD 튜닝 (형 2026-12-06) — 케이스를 스테빌라이저 앞으로 (형 2026-12-07) */
    host.after(isl); try { window.__i18n && window.__i18n.apply(isl); } catch (e) {}
    isl.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation();
      if (b.dataset.jk) { lpJk = !lpJk; if (lpJk && moodDeck()) { lampOn = true; lampV = 1; }   /* 무드를 켜면 스탠드도 같이 (전에 단추로 꺼 뒀어도) */ try { localStorage.setItem('alListenJk', lpJk ? '1' : '0'); if (lampOn) localStorage.setItem('apLamp', '1'); } catch (er) {} }
      else if (b.dataset.lampopen) openLampPop(b); else if (b.dataset.lbopen) openLabelPop(b); else if (b.dataset.cartopen) openCartPop(b); else if (b.dataset.vcopen) openVcPop(b); else if (b.dataset.cdpropen) openCdPrPop(b); else if (b.dataset.stabopen) openStabPop(b); else if (b.dataset.caseopen) openCasePop(b); else if (b.dataset.ttopen) openTtPop(b); else if (b.dataset.tlopen) openTlPop(b); else if (b.dataset.tsopen) openTsPop(b); else if (b.dataset.lid) setLpLid(!lpLidOn); }); } }
{ const np = document.createElement('div'); np.id = 'jknp'; np.className = 'jknp'; np.innerHTML = '<div class="c"></div><div class="t"></div><div class="p"></div>'; document.body.appendChild(np);
  let last = ''; setInterval(() => { const on = jkFloor(); document.documentElement.classList.toggle('jkfloor', on); const jb = document.querySelector('#tune button[data-jk]'); if (jb) { jb.style.setProperty('display', toon || (deck === 'tape' && tapeModel === 3) ? 'none' : '', 'important');   /* important: index.html .v-jk 규칙에 밀려 안 숨던 것 (12/12). 테이프 1도 무드(스탠드·스피커)가 생겨 단추 보임 (형 12/12) */ const tt = moodDeck() ? 'm' : 'x'; if (jb.dataset.tt !== tt) { jb.dataset.tt = tt; jb.title = tt === 'm' ? 'Mood' : 'Album jacket on the floor'; } }   /* 일러스트·선에선 재킷 단추 숨김 — 3D로 돌아오면 고른 대로 */ if (jb && jb.dataset.st !== String(lpJk)) { jb.dataset.st = String(lpJk); jb.innerHTML = lpJk ? JK_FLOOR : JK_UP; }   /* 형 2026-12-06: 지금처럼 = 서 있는 네모, 바닥 = 눕힌 네모 — 그림으로 구분 */ const ti = document.getElementById('tune'); if (ti) { const lb = ti.querySelector('button[data-lampopen]'); if (lb) lb.style.display = on && moodDeck() ? '' : 'none';   /* 스탠드가 있는 무드에서만 */ ti.style.display = deck === 'lp' || deck === 'cd' || deck === 'tape' ? '' : 'none';  /* 테이프 1엔 케이스 바닥 없음 — 테이프 2는 카세트 케이스 (형 2026-12-07) */ ti.querySelectorAll('.ttp').forEach((e) => { e.style.display = deck === 'tape' ? '' : 'none'; }); ti.querySelectorAll('button[data-ttopen]').forEach((b) => { const v = ttStyle(tpType); if (b.getAttribute('style') !== v) b.setAttribute('style', v); }); ti.querySelectorAll('button[data-tlopen]').forEach((b) => { const v = tlStyle(tpLabel); if (b.getAttribute('style') !== v) b.setAttribute('style', v); }); ti.querySelectorAll('button[data-tsopen]').forEach((b) => { const v = tsStyle(tpShell); if (b.getAttribute('style') !== v) b.setAttribute('style', v); }); ti.querySelectorAll('.tlp').forEach((e) => { e.style.display = deck === 'lp' ? '' : 'none'; }); ti.querySelectorAll('.tcd').forEach((e) => { e.style.display = deck === 'cd' ? '' : 'none'; });  ti.querySelectorAll('button[data-caseopen]').forEach((b) => { b.style.display = jkFloor() ? '' : 'none'; if (b.dataset.k !== cdCase) { b.dataset.k = cdCase; b.innerHTML = caseSvg(cdCase); } }); ti.querySelectorAll('button[data-stabopen]').forEach((b) => { b.style.display = cdModel === 1 ? '' : 'none'; if (b.dataset.k !== cdStab) { b.dataset.k = cdStab; b.innerHTML = stabSvg(cdStab); } }); ti.querySelectorAll('button[data-cdpropen]').forEach((b) => { const v = cdPrStyle(cdPr); if (b.getAttribute('style') !== v) b.setAttribute('style', v); });   /* 튜닝 칸 단추 모양을 지금 고른 것으로 */
      ti.querySelectorAll('button[data-lbopen]').forEach((b) => { const v = lblStyle(lpLabel); if (b.getAttribute('style') !== v) b.setAttribute('style', v); }); ti.querySelectorAll('button[data-cartopen]').forEach((b) => { if (b.dataset.ck !== lpCart) { b.innerHTML = cartSvg(lpCart); b.dataset.ck = lpCart; } }); ti.querySelectorAll('button[data-vcopen]').forEach((b) => { const v = vcStyle(lpVc); if (b.getAttribute('style') !== v) b.setAttribute('style', v); }); ti.querySelectorAll('button[data-lid]').forEach((b) => { if (!b.firstChild) b.innerHTML = LID_SVG; b.classList.toggle('on', lpLidOn); }); }
    if (!on) return; const T = $('h-tt').textContent || '', k = T.indexOf(':'), comp = window.__demoComposer || (() => { try { return roonComp(); } catch (e) { return now && now.ok && now.composer ? String(now.composer) : ''; } })() || (k > 0 && k < 40 ? T.slice(0, k) : ''), /* 형 2026-12-11 '바닥 재킷 아래 줄에 작곡가 안 나옴': Apple·Roon 작곡가도 */ tr = ($('i-nt').textContent || T).replace(/^\d+-\d+\s+/, ''), pf = window.__demoArtist || $('h-al').textContent || '', key = comp + '|' + tr + '|' + pf;
    if (key !== last) { last = key; np.children[0].textContent = comp; np.children[1].textContent = tr; np.children[2].textContent = pf; } trkSync(); }, 400);
  /* 형 12/12 '곡명 누르면 목록': 무드에선 오른쪽 곡목을 숨기니, 아래 곡명을 누르면 그 위로 목록 — 고르면 원래 목록의 그 곡을 누른 것과 같음(판 뒤집기 포함), 고르거나 바깥을 누르면 닫힘 */
  const tt = np.children[1], rows = () => [...$('list').children], canPick = () => document.documentElement.classList.contains('ampon') && rows().some((x) => x.dataset.i != null);
  const trkSync = () => { const ok = canPick(); if (np.classList.contains('pick') !== ok) { np.classList.toggle('pick', ok); if (ok) { tt.setAttribute('role', 'button'); tt.tabIndex = 0; } else { tt.removeAttribute('role'); tt.removeAttribute('tabindex'); } }
    const pop = document.querySelector('.lbpop[data-k=trk]'); if (!pop) return; if (!ok) { pop.remove(); return; } const c = $('list').querySelector('button.cur'); pop.querySelectorAll('button').forEach((b) => b.classList.toggle('on', !!c && b.dataset.i === c.dataset.i)); };
  const openTrk = () => { let pop = $('lbpop'); if (pop) { const same = pop.dataset.k === 'trk'; pop.remove(); if (same) return; } if (!canPick()) return;
    pop = document.createElement('div'); pop.id = 'lbpop'; pop.className = 'lbpop'; pop.dataset.k = 'trk';
    for (const r of rows()) { if (r.dataset.i == null) { const h = document.createElement('div'); h.className = 'sh'; h.textContent = r.textContent; pop.appendChild(h); continue; } const b = document.createElement('button'), n = document.createElement('b'), t = document.createElement('span'); b.type = 'button'; b.dataset.i = r.dataset.i; n.textContent = r.firstElementChild ? r.firstElementChild.textContent : ''; t.textContent = r.lastElementChild ? r.lastElementChild.textContent : r.textContent; b.append(n, t); pop.appendChild(b); }
    document.body.appendChild(pop); pop.style.bottom = Math.round(innerHeight - np.getBoundingClientRect().top + 10) + 'px'; popOff(pop, tt); trkSync(); const on = pop.querySelector('button.on'); if (on) pop.scrollTop = on.offsetTop - pop.clientHeight / 2;
    pop.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); const r = $('list').querySelector('button[data-i="' + b.dataset.i + '"]'); pop.remove(); if (r) r.click(); }); };
  tt.addEventListener('click', (e) => { e.stopPropagation(); openTrk(); }); tt.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); openTrk(); } }); }
/* 튜닝 (형 2026-12-06): 라벨 · 카트리지 · 판 색깔을 한 단추로 — 누르면 세 줄 목록이 위로, 골라도 닫히지 않음(이것저것 맞춰 보게), 바깥 누르면 닫힘 */
const VC_RING = { black: '#121213', red: '#a5141a', blue: '#1d3f9a', yellow: '#e3ad16', white: '#e8e6e1', marble: '#b9b7b2', swirl: '#c4607c', spiral: '#8a8a8a', photo: '#8a8a8a', mimi: '#c97a2b', 'zoe-violin': '#d5d3cf', 'zoe-neon': '#2ff3e0', 'zoe-lotus': '#e8507a', 'zoe-sax': '#d9a62a' };
const tuneStyle = () => lblStyle(lpLabel) + ';--vcr:' + (VC_RING[lpVc] || VC_RING.black);
function openTunePop(anchor) { let pop = $('lbpop'); if (pop) { pop.remove(); if (pop.dataset.k === 'tune') return; }
  pop = document.createElement('div'); pop.id = 'lbpop'; pop.className = 'lbpop tunepop'; pop.dataset.k = 'tune';
  const col = (cls, head, html) => '<div class="tcol ' + cls + '"><div class="th">' + head + '</div>' + html + '</div>';
  const draw = () => { pop.innerHTML = col('', 'Label', LP_LABEL_LIST.map((r) => r[0] === '-' ? '<div class="lbh"></div>' : '<button type="button" data-lbk="' + r[0] + '" aria-label="' + r[1] + '" class="' + (r[0] === lpLabel ? 'on' : '') + '"><i style="' + r[2] + '"></i></button>').join(''))
      + col('cartpop', 'Cartridge', CART_LIST.map((r) => '<button type="button" data-ck="' + r[0] + '" aria-label="' + r[1] + '" class="' + (r[0] === lpCart ? 'on' : '') + '"><i>' + cartSvg(r[0]) + '</i></button>').join(''))
      + col('vcpop', 'Record colour', vcList().map((r) => '<button type="button" data-vk="' + r[0] + '" aria-label="' + r[1] + '" class="' + (r[0] === lpVc ? 'on' : '') + '"><i style="' + vcStyle(r[0]) + '"></i></button>').join(''));
    try { window.__i18n && window.__i18n.apply(pop); } catch (e) {} };
  draw(); document.body.appendChild(pop); const reDraw = () => { if (pop.isConnected) draw(); else removeEventListener('apphoto', reDraw); }; addEventListener('apphoto', reDraw); /* 사진 저장하면 빈 칸(+)이 새로 생김 */
  const a = anchor.getBoundingClientRect(), w = pop.offsetWidth; pop.style.left = Math.round(Math.max(8, Math.min(innerWidth - w - 8, a.left + a.width / 2 - w / 2))) + 'px'; pop.style.bottom = Math.round(innerHeight - a.top + 10) + 'px';
  pop.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); const d = b.dataset;
    if (d.lbk) setLpLabel(d.lbk); else if (d.ck) setLpCart(d.ck); else if (d.vk) setLpVc(d.vk); else return;
    b.parentNode.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); });
  setTimeout(() => { const off = (e) => { if (!pop.isConnected) { removeEventListener('pointerdown', off, true); return; } if (!pop.contains(e.target) && !anchor.contains(e.target)) { pop.remove(); removeEventListener('pointerdown', off, true); } }; addEventListener('pointerdown', off, true); }, 0); }
/* 판 색깔 (형 2026-12-06): 카트리지처럼 위로 뜨는 목록, 그림만 */
function swirlThumb() {   /* 소용돌이 작은 그림: 3D와 같은 세 색 나선 */
  const N = 96, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), im = x.createImageData(N, N), P = [[196, 96, 124], [228, 222, 206], [90, 160, 172]];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const qx = (i / N - 0.5) * 0.30, qy = (0.5 - j / N) * 0.30, r = Math.hypot(qx, qy), ph = Math.atan2(qy, qx) / 6.28318531, t = ((ph * 3 + r * 16) % 1 + 1) % 1, k = Math.min(2, Math.floor(t * 3)), q = (j * N + i) * 4;
    for (let ch = 0; ch < 3; ch++) im.data[q + ch] = P[k][ch]; im.data[q + 3] = 255; }
  x.putImageData(im, 0, 0); return c.toDataURL();
}
function spiralThumb() {   /* 최면 나선 작은 그림: 3D와 같은 계산 (형 2026-12-07) */
  const N = 96, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), im = x.createImageData(N, N), fr = (v) => v - Math.floor(v);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const qx = (i / N - 0.5) * 0.30, qy = (0.5 - j / N) * 0.30, r = Math.max(1e-3, Math.hypot(qx, qy)), ph = Math.atan2(qy, qx) / 6.28318531, a = fr(ph * 2 + r * 60), w = (a > 0.25 && a < 0.75) ? 232 : 22, q = (j * N + i) * 4;
    im.data[q] = im.data[q + 1] = im.data[q + 2] = w; im.data[q + 3] = 255; }
  x.putImageData(im, 0, 0); return c.toDataURL();
}
function marbleThumb() {   /* 마블 작은 그림: 3D 판과 같은 계산(셰이더 vfb)으로 그림 */
  const N = 96, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), im = x.createImageData(N, N), fr = (v) => v - Math.floor(v);
  const hash = (px, py) => { px = fr(px * 123.34); py = fr(py * 456.21); const d = px * (px + 45.32) + py * (py + 45.32); px += d; py += d; return fr(px * py); };
  const vno = (px, py) => { const ix = Math.floor(px), iy = Math.floor(py); let fx = px - ix, fy = py - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); const a = hash(ix, iy), b = hash(ix + 1, iy), cc = hash(ix, iy + 1), d = hash(ix + 1, iy + 1); return (a + (b - a) * fx) + ((cc + (d - cc) * fx) - (a + (b - a) * fx)) * fy; };
  const vfb = (px, py) => { let v = 0, a = 0.5; for (let i = 0; i < 5; i++) { v += a * vno(px, py); px = px * 2.03 + 17.1; py = py * 2.03 + 17.1; a *= 0.5; } return v; };
  const W = [232, 230, 225], B = [28, 28, 29];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const qx = (i / N - 0.5) * 0.30, qy = (j / N - 0.5) * 0.30, r = Math.hypot(qx, qy), sa = r * 22, cs = Math.cos(sa), sn = Math.sin(sa), ux = (cs * qx - sn * qy) * 26, uy = (sn * qx + cs * qy) * 26;
    const w = vfb(ux + 1.8 * vfb(ux + 3.1, uy + 3.1), uy + 1.8 * vfb(ux + 7.7, uy + 7.7)), e = Math.abs(w - 0.5) - 0.012, vein = 1 - Math.min(1, Math.max(0, e / 0.035)), t = Math.min(1, 0.9 * vein + 0.55 * Math.min(1, Math.max(0, (w - 0.58) / 0.14))), k = (j * N + i) * 4;
    for (let ch = 0; ch < 3; ch++) im.data[k + ch] = W[ch] + (B[ch] - W[ch]) * t; im.data[k + 3] = 255; }
  x.putImageData(im, 0, 0); return c.toDataURL();
}
const VC_BG = { black: '#121213', red: '#a5141a', blue: '#1d3f9a', yellow: '#e3ad16', white: '#e8e6e1', marble: 'url(' + marbleThumb() + ') center/cover', swirl: 'url(' + swirlThumb() + ') center/cover', spiral: 'url(' + spiralThumb() + ') center/cover', mimi: 'url(./vinyl/mimi-disc.jpg?v=1) center/cover', 'zoe-violin': 'url(labels/ap-zoe-violin-s.jpg) center/cover', 'zoe-neon': 'url(labels/ap-zoe-neon-s.jpg?v=2) center/cover', 'zoe-lotus': 'url(labels/ap-zoe-lotus-s.jpg?v=1) center/cover', 'zoe-sax': 'url(labels/ap-zoe-sax-s.jpg?v=1) center/cover' };
/* 내 사진 판 (형 2026-12-06: 미미 사진) — 고른 사진은 이 기기(localStorage)에만, 어디로도 안 올림. 이미 고른 상태에서 다시 누르면 사진 바꾸기 */
/* 사진 여러 장 (형 2026-12-08 '하나 저장하면 아래에 추가 빈칸'): photo·photo2…photo8, 이 기기 localStorage에만. 사진이 있는 칸 + 빈 칸 하나 */
const PH_MAX = 8, PH_KEYS = Array.from({ length: PH_MAX }, (_, i) => i ? 'photo' + (i + 1) : 'photo'), isPh = (k) => PH_KEYS.includes(k), phStore = (k) => 'alListenPhotoDisc' + (k === 'photo' ? '' : k.slice(5));
const PHU = {}; PH_KEYS.forEach((k) => { try { const v = localStorage.getItem(phStore(k)); if (v) PHU[k] = v; } catch (e) {} });
const TPH_KEYS = PH_KEYS.map((k) => 't' + k), isTph = (k) => TPH_KEYS.includes(k), tpStore = (k) => 'alListenTapePhoto' + k.slice(6), PHT = {}; TPH_KEYS.forEach((k) => { try { const v = localStorage.getItem(tpStore(k)); if (v) PHT[k] = v; } catch (e) {} });   /* 테이프 라벨 내 사진 (형 2026-12-08) — LP·CD 원형 사진과 따로 (모양이 달라서) */
const tphSlots = () => { const have = TPH_KEYS.filter((k) => PHT[k]), next = TPH_KEYS.find((k) => !PHT[k]); return next ? have.concat(next) : have; };
const TAPE_SHAPE = { ar: 1362 / 587, r: 33 / 1362, win: [223 / 1362, 220 / 1362, 903 / 1362, 277 / 1362] };   /* render-tape.js 라벨(103,117 / 1362×587)과 가운데 알약 창 */
const phSlots = () => { const have = PH_KEYS.filter((k) => PHU[k]), next = PH_KEYS.find((k) => !PHU[k]); return next ? have.concat(next) : have; };   /* 사진 칸들 + 빈 칸(+) 하나 */
let pdUrl = PHU.photo || '';
function pdEmptyThumb() { const N = 96, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'); x.fillStyle = '#2c2c2e'; x.fillRect(0, 0, N, N); x.fillStyle = 'rgba(255,255,255,.85)'; x.fillRect(N / 2 - 1.5, 66, 3, 18); x.fillRect(N / 2 - 9, 73.5, 18, 3); return c.toDataURL(); }
const PD_SRC = { mimi: './vinyl/mimi-disc.jpg?v=1', 'zoe-violin': './vinyl/zoe-violin-disc.jpg?v=1', 'zoe-neon': './labels/ap-zoe-neon.jpg?v=2', 'zoe-lotus': './labels/ap-zoe-lotus.jpg?v=1', 'zoe-sax': './labels/ap-zoe-sax.jpg?v=1' };   /* 착시 판 (형 12/12 '바깥 LP판에'): 판 전체 그림, 라벨이 가운데를 덮음 */   /* 미미 판 (형 2026-12-06: 아리가 그린 우리 미미, 기본 목록) */
let pdShown = '';
function pdApply() { pdUrl = PHU.photo || ''; const em = pdEmptyThumb(); PH_KEYS.forEach((k) => { VC_BG[k] = 'url(' + (PHU[k] || em) + ') center/cover'; VC_RING[k] = '#8a8a8a'; }); pdShown = ''; }
function pdTex() { const src = isPh(lpVc) ? PHU[lpVc] : PD_SRC[lpVc]; if (!src || pdShown === src) return; pdShown = src; const im = new Image(); im.onload = () => { if (pdShown === src) try { renderer.setPhotoDisc(im); } catch (e) {} }; im.src = src; }   /* 그림 판은 고른 것만 올림 (사진 판·미미 판이 같은 자리를 씀) */
/* 사진 맞추기 창 (형 2026-12-08 '신분증 찍을 때처럼'): 원 안에서 끌어 옮기고, 두 손가락·휠·막대로 크기. 원 밖은 어둡게, 가운데 점선 = 가려지는 자리 */
function phEdit(im, inner, cb, shape) {   /* shape: 테이프 라벨 틀 { ar: 가로/세로, r: 모서리, win: [x,y,w,h] 가운데 창 (라벨 너비 1 기준) } — 형 2026-12-08 '테이프 틀 잡아줘' */
  const W = im.naturalWidth || im.width, H = im.naturalHeight || im.height, ov = document.createElement('div');
  ov.style.cssText = 'position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.9);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;touch-action:none;-webkit-user-select:none;user-select:none';
  const D0 = Math.round(Math.min(innerWidth * 0.86, innerHeight * 0.62, 460)), DW = shape ? Math.round(Math.min(innerWidth * 0.92, 620)) : D0, DH = shape ? Math.round(DW / shape.ar) : D0, dpr = Math.min(2, devicePixelRatio || 1), cv = document.createElement('canvas');
  cv.width = Math.round(DW * dpr); cv.height = Math.round(DH * dpr); cv.style.cssText = 'position:static;inset:auto;display:block;flex:none;width:' + DW + 'px;height:' + DH + 'px;cursor:grab;touch-action:none';   /* 3D 캔버스용 공통 설정이 먹지 않게 */
  const zr = document.createElement('input'); zr.type = 'range'; zr.min = 0; zr.max = 1000; zr.style.cssText = 'width:' + Math.min(DW, 320) + 'px;accent-color:#fff';
  const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:12px';
  const bt = (t, main) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.style.cssText = 'min-width:110px;padding:5px 18px;border-radius:6px;font:600 15px -apple-system,system-ui,sans-serif;color:#fff;background:' + (main ? 'rgba(255,255,255,.22)' : 'transparent') + ';border:1px solid rgba(255,255,255,' + (main ? '.6' : '.35') + ')'; return b; };
  const no = bt('Cancel'), ok = bt('Save', true); row.append(no, ok);
  const tip = document.createElement('div'); tip.textContent = 'Drag to move. Pinch or scroll to resize.'; tip.style.cssText = 'color:rgba(255,255,255,.6);font:13px -apple-system,system-ui,sans-serif;text-align:center;padding:0 20px';
  ov.append(cv, zr, tip, row); document.body.appendChild(ov); try { window.__i18n && window.__i18n.apply(ov); } catch (e) {}
  const sMin = Math.min(DW / W, DH / H) * 0.6, sCov = Math.max(DW / W, DH / H), sMax = sCov * 6;   /* 처음 = 틀을 꽉 채움 */
  let sc = sCov, ox = 0, oy = 0;   /* sc: 사진 1px → 화면 px, ox·oy: 사진 가운데가 틀 가운데에서 떨어진 거리(화면 px) */
  const zv = () => Math.round(Math.log(sc / sMin) / Math.log(sMax / sMin) * 1000), setZ = (v, cx = 0, cy = 0) => { const n = Math.max(sMin, Math.min(sMax, v)), k = n / sc; ox = cx + (ox - cx) * k; oy = cy + (oy - cy) * k; sc = n; };
  const x = cv.getContext('2d');
  const rr = (X, Y, w, h, r) => { x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); };
  const frame = () => { if (!shape) { const R = DW / 2; x.arc(R, R, R - 1, 0, Math.PI * 2); } else rr(1, 1, DW - 2, DH - 2, shape.r * DW); };
  const draw = () => { const R = DW / 2; x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, DW, DH); x.fillStyle = '#000'; x.fillRect(0, 0, DW, DH);
    x.drawImage(im, DW / 2 + ox - W * sc / 2, DH / 2 + oy - H * sc / 2, W * sc, H * sc);
    x.fillStyle = 'rgba(0,0,0,.62)'; x.beginPath(); x.rect(0, 0, DW, DH); frame(); x.fill('evenodd');   /* 틀 밖은 어둡게 */
    x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 1.5; x.beginPath(); frame(); x.stroke();
    x.setLineDash([5, 5]); x.strokeStyle = 'rgba(255,255,255,.55)'; x.beginPath();
    if (!shape) x.arc(R, R, R * inner, 0, Math.PI * 2); else { const [a, b, w, h] = shape.win.map((v) => v * DW); rr(a, b, w, h, h / 2); }   /* 점선 = 가려지는 자리 (테이프: 가운데 창) */
    x.stroke(); x.setLineDash([]);
    zr.value = zv(); };
  draw();
  const P = new Map(); let last = null;
  const mid = () => { const a = [...P.values()]; return a.length > 1 ? { x: (a[0].x + a[1].x) / 2, y: (a[0].y + a[1].y) / 2, d: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) } : { x: a[0].x, y: a[0].y, d: 0 }; };
  cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); P.set(e.pointerId, { x: e.clientX, y: e.clientY }); last = mid(); cv.style.cursor = 'grabbing'; });
  cv.addEventListener('pointermove', (e) => { if (!P.has(e.pointerId)) return; P.set(e.pointerId, { x: e.clientX, y: e.clientY }); const m = mid(), r = cv.getBoundingClientRect();
    if (last) { ox += m.x - last.x; oy += m.y - last.y; if (m.d && last.d) setZ(sc * m.d / last.d, m.x - r.left - DW / 2, m.y - r.top - DH / 2); } last = m; draw(); });
  const up = (e) => { P.delete(e.pointerId); last = P.size ? mid() : null; cv.style.cursor = 'grab'; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', (e) => { e.preventDefault(); const r = cv.getBoundingClientRect(); setZ(sc * Math.exp(-e.deltaY * 0.0015), e.clientX - r.left - DW / 2, e.clientY - r.top - DH / 2); draw(); }, { passive: false });
  zr.addEventListener('input', () => { setZ(sMin * Math.pow(sMax / sMin, zr.value / 1000)); draw(); });
  const end = (c) => { ov.remove(); cb(c); };
  no.addEventListener('click', () => end(null));
  ok.addEventListener('click', () => { const SW = Math.min(1600, Math.max(shape ? 900 : 512, Math.round(DW / sc))), k = SW / DW, SH = Math.round(DH * k), c = document.createElement('canvas'); c.width = SW; c.height = SH; const y = c.getContext('2d');   /* 틀 너비 = 사진 원본 해상도만큼 (최대 1600) */
    y.fillStyle = '#000'; y.fillRect(0, 0, SW, SH); y.drawImage(im, (DW / 2 + ox - W * sc / 2) * k, (DH / 2 + oy - H * sc / 2) * k, W * sc * k, H * sc * k); end(c); });
}
function pdPick(done, k) { k = isPh(k) || isTph(k) ? k : 'photo'; const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.style.cssText = 'position:fixed;left:-9999px;opacity:0'; document.body.appendChild(inp); setTimeout(() => inp.remove(), 600000);   /* 형 2026-12-08 '아이폰에서 사진 골랐는데 적용 안 됨': 아이폰은 화면에 안 붙은 고르기 칸을 버려서 고른 뒤 신호가 안 올 수 있음 → 붙여 둠 */
  inp.onchange = () => { const f = inp.files && inp.files[0]; if (!f) return;
    /* 형 2026-12-08 '선택을 못함': 아이폰 실기기는 iCloud 원본·큰 HEIC를 여는 데 오래 걸리거나 조용히 실패 → 바로 '불러오는 중' 띄우고, 큰 사진은 줄여서 열고, 실패하면 알림 */
    const wt = document.createElement('div'); wt.style.cssText = 'position:fixed;inset:0;z-index:61;background:rgba(0,0,0,.75);display:flex;align-items:center;justify-content:center;color:#fff;font:15px -apple-system,system-ui,sans-serif;text-align:center;padding:0 30px'; wt.textContent = 'Loading photo…'; document.body.appendChild(wt); try { window.__i18n && window.__i18n.apply(wt); } catch (e) {}
    const fail = () => { wt.textContent = "Couldn't open this photo. Try another one."; try { window.__i18n && window.__i18n.apply(wt); } catch (e) {} wt.onclick = () => wt.remove(); setTimeout(() => wt.remove(), 4000); };
    const open = (im) => { wt.remove(); if (isTph(k)) phEdit(im, 0, onCut, TAPE_SHAPE); else phEdit(im, done ? 0.39 : R_LABEL / R_DISC, onCut); };
    const shrink = (src, w, h) => { const m = 2400 / Math.max(w, h); if (m >= 1) return null; const c = document.createElement('canvas'); c.width = Math.round(w * m); c.height = Math.round(h * m); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); return c; };   /* 큰 사진은 2400px로: 아이폰 메모리 한도 */
    const viaImg = () => { const u = URL.createObjectURL(f), im = new Image(); im.onload = () => { const c = shrink(im, im.naturalWidth, im.naturalHeight); open(c || im); setTimeout(() => URL.revokeObjectURL(u), 1000); }; im.onerror = () => { URL.revokeObjectURL(u); fail(); }; im.src = u; };
    if (!f.size) { fail(); return; }
    if (window.createImageBitmap) createImageBitmap(f).then((b) => { const c = shrink(b, b.width, b.height); if (c) { b.close && b.close(); open(c); } else { const c2 = document.createElement('canvas'); c2.width = b.width; c2.height = b.height; c2.getContext('2d').drawImage(b, 0, 0); b.close && b.close(); open(c2); } }).catch(viaImg); else viaImg();
    function onCut(c) { if (!c) return; try { localStorage.setItem('alPhPickOk', '1'); } catch (e) {}
      if (isTph(k)) { let d = c.toDataURL('image/jpeg', 0.9); try { localStorage.setItem(tpStore(k), d); } catch (e) { d = c.toDataURL('image/jpeg', 0.75); try { localStorage.setItem(tpStore(k), d); } catch (e2) {} } PHT[k] = d; if (done) done(); return; }   /* 테이프 라벨 사진 */   /* 형 2026-12-08: 원형 틀에서 위치·크기 맞춘 뒤 저장 (CD 가운데 투명 테 / LP 라벨 자리를 점선으로) */
      let d = c.toDataURL('image/jpeg', 0.9); try { localStorage.setItem(phStore(k), d); } catch (e) { d = c.toDataURL('image/jpeg', 0.75); try { localStorage.setItem(phStore(k), d); } catch (e2) {} }
      PHU[k] = d; pdApply(); try { delete cdPrImgs[k]; } catch (e) {} dispatchEvent(new CustomEvent('apphoto')); if (done) done(); else { lpVc = k; try { localStorage.setItem('alListenLpVc', lpVc); } catch (e) {} if (typeof skinDots === 'function') skinDots(); pdTex(); } }   /* 이미 '내 사진'일 때 새로 고르면 setLpVc가 고르기 창을 또 열려고 해 새 사진이 안 붙던 것 → 바로 붙임 */   /* done: CD 인쇄에서 부를 때 (형 2026-12-07) */
  };
  let seen = false; try { seen = localStorage.getItem('alPhPickOk') === '1'; } catch (e) {}
  if ((PHONE || /iPhone|iPad/.test(navigator.userAgent)) && !seen) {   /* 형 2026-12-08: 아이폰 사진 창은 고른 뒤 오른쪽 위 ✓까지 눌러야 함 → 모르면 안 되는 줄 앎. 사진 창이 화면 아래를 덮어서 먼저 작은 카드로 알려 주고, 카드 단추로 창을 엶. 한 번 저장하면 다시 안 나옴. 없애려면 이 블록만 지우면 됨 */
    const bg = document.createElement('div'); bg.style.cssText = 'position:fixed;inset:0;z-index:62;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center;padding:0 16px calc(28px + env(safe-area-inset-bottom))';
    const cd = document.createElement('div'); cd.style.cssText = 'width:100%;max-width:360px;padding:18px;border-radius:8px;background:#1c1c1e;color:#fff;font:15px -apple-system,system-ui,sans-serif;text-align:center;display:flex;flex-direction:column;gap:14px';
    const tx = document.createElement('div'); tx.textContent = 'After choosing a photo, tap ✓ at the top right.';
    const go = document.createElement('button'); go.type = 'button'; go.textContent = 'Choose photo'; go.style.cssText = 'padding:6px;border-radius:6px;font:600 15px -apple-system,system-ui,sans-serif;color:#fff;background:rgba(255,255,255,.22);border:1px solid rgba(255,255,255,.6)';
    cd.append(tx, go); bg.append(cd); document.body.appendChild(bg); try { window.__i18n && window.__i18n.apply(bg); } catch (e) {}
    bg.addEventListener('click', (e) => { if (e.target === bg) { bg.remove(); inp.remove(); } });
    go.addEventListener('click', () => { bg.remove(); inp.click(); }); return; }
  inp.click(); }
pdApply();
const vcStyle = (k) => '--vcb:' + (VC_BG[k] || VC_BG.black);
const VC_BASE = [['black', 'Black'], ['red', 'Red'], ['blue', 'Blue'], /* 형 2026-12-12: 노랑·흰색·마블 뺌 — 되살리려면 ['yellow', 'Yellow'], ['white', 'White'], ['marble', 'Marble'] 를 파랑 뒤에 */ ['swirl', 'Swirl'], ['spiral', 'Spiral'], ['mimi', 'Mimi'], ['zoe-violin', 'Violinists'], ['zoe-sax', 'Saxophonists'], ['zoe-neon', 'Neon rings'], ['zoe-lotus', 'Lotus']], vcList = () => VC_BASE.concat(phSlots().map((k) => [k, 'My photo']));
let lpVc = (() => { try { const v = localStorage.getItem('alListenLpVc'); return v in VC_BG && (VC_BASE.some((r) => r[0] === v) || isPh(v)) && (!isPh(v) || PHU[v]) ? v : 'black'; } catch (e) { return 'black'; } })();
pdTex();
function setLpVc(v) { if (isPh(v) && (!PHU[v] || lpVc === v) && !setLpVc.inPick) { setLpVc.inPick = 1; pdPick(null, v); setLpVc.inPick = 0; return; } /* 빈 칸 = 새 사진, 고른 사진을 다시 누르면 바꾸기 */ lpVc = v in VC_BG ? v : 'black'; try { localStorage.setItem('alListenLpVc', lpVc); } catch (e) {} if (typeof skinDots === 'function') skinDots();  pdTex(); zoeSide(); }
function zoeSide() { const z = lpVc.startsWith('zoe-') || lpLabel.startsWith('zoe-'); if (zoeSide.z === z) return; zoeSide.z = z; setNoSide(z); try { renderer.setLabel(['']); } catch (e) {} }   /* 착시 판·라벨엔 A·B 표시 없음 */
function openVcPop(anchor) { let pop = $('lbpop'); if (pop) { pop.remove(); if (pop.dataset.k === 'vc') return; }
  pop = document.createElement('div'); pop.id = 'lbpop'; pop.className = 'lbpop vcpop'; pop.dataset.k = 'vc';
  pop.innerHTML = vcList().map((r, i) => (i === 1 ? '<div class="lbh"></div>' : '') + '<button type="button" data-vk="' + r[0] + '" aria-label="' + r[1] + '" class="' + (r[0] === lpVc ? 'on' : '') + '"><i style="' + vcStyle(r[0]) + '"></i></button>').join('');
  document.body.appendChild(pop); popOff(pop, anchor); try { window.__i18n && window.__i18n.apply(pop); } catch (e) {} lbMore(pop);
  const a = anchor.getBoundingClientRect(), w = pop.offsetWidth; pop.style.left = Math.round(Math.max(8, Math.min(innerWidth - w - 8, a.left + a.width / 2 - w / 2))) + 'px'; pop.style.bottom = Math.round(innerHeight - a.top + 10) + 'px';
  pop.addEventListener('click', (e) => { const b = e.target.closest('[data-vk]'); if (!b) return; e.stopPropagation(); setLpVc(b.dataset.vk); pop.remove(); });
}
/* CD 인쇄면 (형 2026-12-06): 표지 그림 / 은색 반사면에 글자만(초기 CD) / 흰 인쇄 / 골드 CD */
const CDPR_LIST = [['cover', 'Album cover'], ['silver', 'Silver'], ['gold', 'Gold'], ['g-hiphop-star', 'Hip-hop star'], ['g-hiphop-type', 'Hip-hop type'], ['g-disco-star', 'Disco shooting star'], ['g-disco-heart', 'Disco heart'], ['g-zoe-violin', 'Violinists'], ['g-zoe-sax', 'Saxophonists'], ['g-zoe-neon', 'Neon rings'], ['g-zoe-lotus', 'Lotus'], /* 형 2026-12-08: LP 장르 라벨 8개를 CD 인쇄로도 (라벨 원만 잘라 판 전체에) */ ['dg', 'Yellow band'], ['philips', 'Red band'], /* 형 2026-12-08: 파랑·빨강 줄·주황 뺌 — 되살리려면 ['decca', 'Blue & red'] (빨간 띠 뒤), ['orange', 'Orange'] (파랑 뒤) */ ['emi', 'Red ring'], ['bluenote', 'Blue'], ['mimi', 'Mimi']], cdList = () => CDPR_LIST.concat(phSlots().map((k) => [k, 'My photo']));   /* 형 2026-12-07: 흰색·조용한 은색 뺌(다시 넣으려면 ['white', 'White'], ['ecm', 'Quiet silver'] 를 이 목록에), 미미 끝, 내 사진 추가 */   /* 옛 CD 레이블 오마주 6장 (형 2026-12-06) — 그림은 아리, 이름·마크만 ANALOG/AP */   /* 미미: LP 미미 그림 그대로 (가운데 빈 원이 CD 인쇄 안쪽 경계와 거의 같음) */
const CDPR_IMG = { mimi: './vinyl/mimi-disc.jpg?v=1' };   /* 6종 CD 인쇄는 그림 대신 코드로 (형 2026-12-07, cd/cd-ink.js) — 옛 아리 그림은 cdprint/ 에 남겨 둠 */
const CDPR_BG = { mimi: 'url(./vinyl/mimi-disc.jpg?v=1) center/cover', dg: 'url(./cdprint/cd-dg-s.jpg?v=1) center/cover', philips: 'url(./cdprint/cd-philips-s.jpg?v=1) center/cover', decca: 'url(./cdprint/cd-decca-s.jpg?v=1) center/cover', emi: 'url(./cdprint/cd-emi-s.jpg?v=1) center/cover', ecm: 'url(./cdprint/cd-ecm-s.jpg?v=1) center/cover', bluenote: 'url(./cdprint/cd-bluenote-s.jpg?v=1) center/cover', silver: 'conic-gradient(from 30deg,#cfd2d6,#f2f3f5,#b9c4d0,#e9e2d4,#cfd2d6,#f4f4f6,#c3cbd6,#cfd2d6)', white: '#e8e6e1', gold: 'conic-gradient(from 30deg,#c9952f,#f3d27a,#b07d22,#e9c262,#c9952f,#f6dc8c,#b8862a,#c9952f)' };
const inkThumbs = {}; function inkThumb(k) {   /* 고르기 칸 작은 그림: 은색 위에 그 인쇄를 작게 */
  const key = k + '|' + ((album && album.title) || ''); if (inkThumbs[key]) return inkThumbs[key];
  const c = document.createElement('canvas'); c.width = c.height = 160; const x = c.getContext('2d'); x.scale(160 / 1024, 160 / 1024);
  try { drawInk(x, k, (album && album.title) || 'Album', (album && album.artist) || 'Artist', ((album && album.tracks) || []).map((t) => t.title || '')); } catch (e) {}
  return (inkThumbs[key] = 'url(' + c.toDataURL('image/png') + ') center/cover,' + CDPR_BG.silver); }
const cdPrStyle = (k) => { if (isPh(k)) return '--vcb:' + VC_BG[k]; if (k.startsWith('g-')) return '--vcb:url(labels/ap-' + k.slice(2) + '-s.jpg) center/cover'; if (INK_KEYS.includes(k)) return '--vcb:' + inkThumb(k); if (k === 'cover') { const u = ($('i-cv') && $('i-cv').getAttribute('src')) || ''; return '--vcb:' + (u ? 'url(' + encodeURI(decodeURI(u)).replace(/[()'"]/g, escape) + ') center/cover' : '#8a8a8a'); } return '--vcb:' + (CDPR_BG[k] || '#8a8a8a'); };
let cdPr = (() => { try { const v = localStorage.getItem('alListenCdPr'); return CDPR_LIST.some((r) => r[0] === v) || (isPh(v) && PHU[v]) ? v : 'cover'; } catch (e) { return 'cover'; } })();
const cdPrImgs = {};   /* 그림 판(미미·옛 레이블)은 한 번 불러 두고 다시 씀 */
const WALKQ = new URLSearchParams(location.search).get('walk'), WALK = ['1', '2', '3', '4', '5', '6', '7', '8'].includes(WALKQ);   /* 시험: 착시 판 (형 12/12) — &walk=1 바이올린(아리 몸 + 코드 활), 2 막대 사람, 3 피아노, 4 회전목마, 5 아리 바이올린 통그림(처음 것) */
let walkImg = null;   /* 아리 그림: 판 원만 잘라 정사각 1024로 (원 자리 = WALK_BOX, 그림 1254px 기준) */
const WALK_BOX = [621, 629, 617];
function cdPrApply() { if (!cd) return; if (WALK) { if (WALKQ === '2') { cd.setPrint('walk'); return; } if (WALKQ === '3') { cd.setPrint('piano'); return; } if (WALKQ === '1') { if (walkImg) { cd.setPrint('walk', walkImg); return; } const im = new Image(); im.onload = () => import('./cd/walk.js?v=10').then(({ keyMagenta, drawViolin }) => { const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'); x.fillStyle = '#e4e3df'; x.fillRect(0, 0, 1024, 1024); drawViolin(x, 1024, keyMagenta(im)); walkImg = c; cd.setPrint('walk', c); }); im.src = 'cd/violinist-body.png?v=1'; return; }   /* 아리 몸 + 코드 팔·활 (형 12/12 '진행해') */
  if (WALKQ === '8') { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 1024; c.getContext('2d').drawImage(im, 0, 0, 1024, 1024); cd.setPrint('walk', c); }; im.src = 'cd/gemini-clock.jpg?v=1'; return; }   /* 제미나이가 그려 준 태엽 판 (형 12/12 '원작자한테 받아오자') */   if (WALKQ === '7') { import('./cd/walk.js?v=10').then(({ drawClock }) => { const c = document.createElement('canvas'); c.width = c.height = 1024; drawClock(c.getContext('2d'), 1024); cd.setPrint('walk', c); }); return; }   /* 태엽·행성 (제미나이 세 번째) */   if (WALKQ === '6') { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 1024; c.getContext('2d').drawImage(im, 0, 0, 1024, 1024); cd.setPrint('walk', c); }; im.src = 'labels/ap-zoe-neon.jpg?v=2'; return; }   /* 형 12/12: 네온은 제미나이가 그린 평판으로 교체 (코드판 drawNeon은 walk.js에 남김, 옛 그림 backups/ap-zoe-neon.code-1212.jpg) */   /* 네온 무늬 (제미나이 참고) */
  if (WALKQ === '4') { if (walkImg) { cd.setPrint('walk', walkImg); return; } const im = new Image(); im.onload = () => import('./cd/walk.js?v=10').then(({ keyHorse, drawHorse }) => { const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'); x.fillStyle = '#e4e3df'; x.fillRect(0, 0, 1024, 1024); drawHorse(x, 1024, keyHorse(im)); walkImg = c; cd.setPrint('walk', c); });   /* 표지처럼 통그림으로 (잉크 방식은 색이 바래 보임) */ im.src = 'cd/carousel-horse.png?v=1'; return; } if (walkImg) { cd.setPrint('walk', walkImg); return; } const im = new Image(); im.onload = () => { const [cx, cy, r] = WALK_BOX, c = document.createElement('canvas'); c.width = c.height = 1024; c.getContext('2d').drawImage(im, cx - r, cy - r, r * 2, r * 2, 0, 0, 1024, 1024); walkImg = c; cd.setPrint('walk', c); }; im.src = 'cd/walk-violin.jpg?v=1'; return; } const k = cdPr /* 한 색 모드: 표지를 그 색 명암으로 */, G = k.startsWith('g-') && LP_LABELS[k.slice(2)], u = isPh(k) ? PHU[k] : G ? G.src : CDPR_IMG[k];   /* 내 사진: LP 사진 판과 같은 사진 */ if (!u) { try { cd.setPrint(k); } catch (e) {} return; }
  if (cdPrImgs[k]) { cd.setPrint(k, cdPrImgs[k]); return; } const im = new Image(); im.onload = () => { let pic = im; if (G && G.c) { const [cx, cy, r] = G.c, c = document.createElement('canvas'); c.width = c.height = 1024; c.getContext('2d').drawImage(im, cx - r, cy - r, r * 2, r * 2, 0, 0, 1024, 1024); pic = c; } /* LP 라벨: 라벨 원만 잘라 CD 판 크기로 */ cdPrImgs[k] = pic; if (cdPr === k) try { cd.setPrint(k, pic); } catch (e) {} }; im.src = u; }
function setCdPr(v) { cdPr = CDPR_LIST.some((r) => r[0] === v) || (isPh(v) && PHU[v]) ? v : 'cover'; try { localStorage.setItem('alListenCdPr', cdPr); } catch (e) {} cdPrApply(); }
cdPrApply();
/* 테이프 종류 (형 2026-12-07 튜닝) — TAPE 1·2 같이 (카세트 앞면 그림을 같이 씀) */
const TT_LIST = [['normal', 'Normal (Type I)'], ['chrome', 'Chrome (Type II)'], ['metal', 'Metal (Type IV)']];
const TT_BG = { normal: 'linear-gradient(160deg,#6b4c38,#3e2a1f)', chrome: 'linear-gradient(160deg,#3a2c27,#1b1412)', metal: 'linear-gradient(160deg,#2a2c31 0%,#55595f 48%,#121315 70%)' };
const ttStyle = (k) => '--vcb:' + (TT_BG[k] || TT_BG.normal);
let tpType = 'normal'; /* 테이프 종류는 뺌 (형 2026-12-07) — 예전: localStorage alListenTapeType */
function setTpType(v) { tpType = TT_LIST.some((r) => r[0] === v) ? v : 'normal'; try { localStorage.setItem('alListenTapeType', tpType); } catch (e) {} try { tape && tape.setTapeType(tpType); } catch (e) {} }
setTpType(tpType);
/* 테이프 라벨 (형 2026-12-07 튜닝) — 앨범 표지(지금 것) + 다섯 가지 */
/* K-pop 태극 라벨은 LP·CD·TAPE 목록에서 뺌 (형 2026-12-08 'K-pop 느낌 안 나'), 되살리려면 세 목록에 'kpop-taeguk' 다시 넣기 — 그림·LP_LABELS 정보는 남김 */ const TL_GENRE = [['g-hiphop-star', 'Hip-hop star'], ['g-hiphop-type', 'Hip-hop type'], ['g-disco-star', 'Disco shooting star'], ['g-disco-heart', 'Disco heart']];   /* 형 2026-12-08 'Tape도 디자인 적용': LP 장르 라벨 8개 (원 가운데를 라벨 크기로) */
const TL_LIST = [['cover', 'Album cover']];   /* 형 2026-12-12: 줄무늬·검정금·빈티지 스테레오 뺌 — 되살리려면 ['stripe', 'Stripes'], ['black', 'Black & gold'], ['stereo', 'Vintage stereo'] 를 다시 넣으면 됨 */   /* 형 2026-12-08: 흰 종이·크라프트지·은박 뺌 — 되살리려면 ['white', 'White paper'], ['kraft', 'Kraft paper'], ['silver', 'Silver foil'] 를 다시 넣으면 됨 (그리는 코드는 render-tape.js에 남아 있음) */
const TL_VINT = [['g-black', 'Black and silver'], ['g-dg', 'Yellow tulip'], ['g-blue', 'Blue and gold'], ['g-red', 'Red'], ['g-impulse', 'Orange and grey'], ['g-bluenote', 'Blue and white'], ['g-verve', 'Black and silver T'], ['mimi', 'Mimi']];   /* 형 2026-12-08 'CD·LP에 썼던 디자인 접목': LP 옛 라벨·재즈 라벨 + 미미 */   /* 옛 LP 스테레오 띠 (형 2026-12-07) */
const TL_BG = { white: 'linear-gradient(#c8372d 0 14%,#f3f0e8 14%)', stripe: 'linear-gradient(#f1ebdd 0 52%,#e8a33a 52% 63%,#e0742f 63% 74%,#c94a35 74% 85%,#8e3a55 85%)', kraft: '#b48d63', black: 'linear-gradient(transparent 44%,#b89a52 44% 52%,transparent 52%),#121212', silver: 'linear-gradient(#e9eaec,#b9bcc1 45%,#d4d6da 55%,#9fa3a9)', stereo: 'linear-gradient(90deg,#c8263a,#ee6a24,#f4c21e,#55b04a,#2f8fd2) 0 0/100% 30% no-repeat,#f2ece0' };
const tlList = () => TL_LIST.slice(0, 1).concat(TL_GENRE, TL_VINT, TL_LIST.slice(1), tphSlots().map((k) => [k, 'My photo'])), tlOk = (v) => tlList().some((r) => r[0] === v) && (!isTph(v) || PHT[v]);
const tlStyle = (k) => { if (k.startsWith('g-') || k === 'mimi') { const t = tlThumb(k); return '--vcb:' + (t ? 'url(' + t + ') center/cover' : '#2c2c2e'); } if (isTph(k)) return '--vcb:' + (PHT[k] ? 'url(' + PHT[k] + ') center/cover' : '#2c2c2e'); if (k === 'cover') { const u = ($('i-cv') && $('i-cv').getAttribute('src')) || ''; return '--vcb:' + (u ? 'url(' + encodeURI(decodeURI(u)).replace(/[()'"]/g, escape) + ') center/cover' : '#8a8a8a'); } return '--vcb:' + (TL_BG[k] || '#8a8a8a'); };
let tpLabel = (() => { try { const v = localStorage.getItem('alListenTapeLabel'); return tlOk(v) ? v : 'cover'; } catch (e) { return 'cover'; } })();
const tlImgs = {};   /* 장르 라벨(원만 잘라 둔 것)·내 사진 그림은 한 번 불러 두고 다시 씀 */
const tlSrc = (k) => k.startsWith('g-') ? LP_LABELS[k.slice(2)] : k === 'mimi' ? { src: './vinyl/mimi-disc.jpg?v=1' } : null;
function circCrop(im, c, N) { const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, [cx, cy, r] = c ? c.map((v) => v * w / 1254) : [w / 2, h / 2, Math.min(w, h) / 2], cv = document.createElement('canvas'); cv.width = cv.height = N; const y = cv.getContext('2d');   /* LP 라벨 그림(1254px 기준 원)에서 원만 잘라 N×N — 원 밖(판 홈)은 라벨 테 색으로 */
  y.drawImage(im, cx - r, cy - r, r * 2, r * 2, 0, 0, N, N); const d = y.getImageData(N / 2, Math.round(N * 14 / 1024), 1, 1).data; y.save(); y.globalCompositeOperation = 'destination-in'; y.beginPath(); y.arc(N / 2, N / 2, N * 500 / 1024, 0, Math.PI * 2); y.fill(); y.restore(); y.globalCompositeOperation = 'destination-over'; y.fillStyle = 'rgb(' + d[0] + ',' + d[1] + ',' + d[2] + ')'; y.fillRect(0, 0, N, N); return cv; }
/* 고르기 칸 그림 (형 2026-12-08 '테이프면 사각'): 원 그림 그대로 말고, 테이프 라벨에 실제로 보이는 네모 부분만 (render-tape.js와 같은 자리: 라벨 1362×587, 원 1300 · 가운데 681,383) */
const tlThumbs = {}, tlThumbBusy = {};
function tlThumb(k) { if (tlThumbs[k]) return tlThumbs[k]; const G = tlSrc(k); if (!G || tlThumbBusy[k]) return ''; tlThumbBusy[k] = 1;
  const im = new Image(); im.onload = () => { const cc = circCrop(im, G.c, 256), W = 232, H = 100, f = W / 1362, S = 1300 * f, t = document.createElement('canvas'); t.width = W; t.height = H; t.getContext('2d').drawImage(cc, 681 * f - S / 2, 383 * f - S / 2, S, S); tlThumbs[k] = t.toDataURL('image/jpeg', 0.88); tlRefresh(); };
  im.src = G.c ? G.src.replace(/\.jpg/, '-s.jpg') : G.src; return ''; }
function tlRefresh() { document.querySelectorAll('#lbpop[data-k=tl] [data-pk]').forEach((b) => { const i = b.querySelector('i'); if (i) i.setAttribute('style', tlStyle(b.dataset.pk)); }); if (typeof skinDots === 'function') skinDots(); }
setTimeout(() => { try { tlList().forEach((r) => tlThumb(r[0])); } catch (e) {} }, 1500);
function tlApply() { const k = tpLabel; if (!tape) return; const G = tlSrc(k), u = isTph(k) ? PHT[k] : G ? G.src : '';
  if (!u) { try { tape.setLabelStyle(k); } catch (e) {} return; }
  if (tlImgs[k]) { try { tape.setLabelStyle(k, tlImgs[k], !!G); } catch (e) {} return; }
  const im = new Image(); im.onload = () => { const pic = G ? circCrop(im, G.c, 1024) : im; tlImgs[k] = pic; if (tpLabel === k) try { tape.setLabelStyle(k, pic, !!G); } catch (e) {} }; im.src = u; }
function setTpLabel(v, force) { if (isTph(v) && !force && (!PHT[v] || tpLabel === v)) { pdPick(() => { delete tlImgs[v]; setTpLabel(v, 1); }, v); return; }   /* 빈 칸(+) = 새 사진, 고른 사진을 다시 누르면 바꾸기 (LP·CD와 같게) */
  tpLabel = tlOk(v) ? v : 'cover'; try { localStorage.setItem('alListenTapeLabel', tpLabel); } catch (e) {} tlApply(); if (force !== 2 && typeof skinDots === 'function') skinDots(); }
setTpLabel(tpLabel, 2);   /* 처음 한 번: 점 목록(VINT_DOTS)은 아래에서 만들어지므로 skinDots 부르지 않음 — LP로 열면 검은 화면 되던 오류 (형 2026-12-08) */
function openTlPop(anchor) { let pop = $('lbpop'); if (pop) { pop.remove(); if (pop.dataset.k === 'tl') return; }
  pop = document.createElement('div'); pop.id = 'lbpop'; pop.className = 'lbpop vcpop'; pop.dataset.k = 'tl';
  pop.innerHTML = tlList().map((r) => '<button type="button" data-pk="' + r[0] + '" aria-label="' + r[1] + '" title="' + r[1] + '" class="' + (r[0] === tpLabel ? 'on' : '') + (isTph(r[0]) && !PHT[r[0]] ? ' add' : '') + '"><i style="' + tlStyle(r[0]) + '"></i></button>').join('');
  document.body.appendChild(pop); popOff(pop, anchor); try { window.__i18n && window.__i18n.apply(pop); } catch (e) {} lbMore(pop);
  const a = anchor.getBoundingClientRect(), w = pop.offsetWidth; pop.style.left = Math.round(Math.max(8, Math.min(innerWidth - w - 8, a.left + a.width / 2 - w / 2))) + 'px'; pop.style.bottom = Math.round(innerHeight - a.top + 10) + 'px';
  pop.addEventListener('click', (e) => { const b = e.target.closest('[data-pk]'); if (!b) return; e.stopPropagation(); pop.remove(); setTpLabel(b.dataset.pk); });
}
/* 카세트 껍데기 색 (형 2026-12-07) — 그림은 render-tape.js TAPE_SHELL */
const TS_LIST = [['black', 'Black'], ['white', 'White'], ['ivory', 'Ivory'], ['red', 'Red'], ['orange', 'Orange'], ['green', 'Green'], ['sky', 'Sky blue'], ['blue', 'Blue'], ['clear', 'Clear']];   /* 투명 (형 2026-12-07) */
const TS_BG = { black: '#1b1b1d', white: '#eeebe4', ivory: '#e6dbc2', red: '#e2281d', orange: '#f29a1c', green: '#5fae35', sky: '#3fa6dc', blue: '#2d5fc4', clear: 'linear-gradient(135deg,rgba(255,255,255,.55),rgba(255,255,255,.12) 45%,rgba(255,255,255,.4) 60%,rgba(255,255,255,.1))' };
const tsStyle = (k) => '--vcb:' + (TS_BG[k] || '#1b1b1d');
let tpShell = (() => { try { const v = localStorage.getItem('alListenTapeShell'); return TS_LIST.some((r) => r[0] === v) ? v : 'black'; } catch (e) { return 'black'; } })();
function setTpShell(v) { tpShell = TS_LIST.some((r) => r[0] === v) ? v : 'black'; try { localStorage.setItem('alListenTapeShell', tpShell); } catch (e) {} try { tape && tape.setShell(tpShell); } catch (e) {} }
setTpShell(tpShell);
function openTsPop(anchor) { let pop = $('lbpop'); if (pop) { pop.remove(); if (pop.dataset.k === 'ts') return; }
  pop = document.createElement('div'); pop.id = 'lbpop'; pop.className = 'lbpop vcpop'; pop.dataset.k = 'ts';
  pop.innerHTML = TS_LIST.map((r) => '<button type="button" data-pk="' + r[0] + '" aria-label="' + r[1] + '" title="' + r[1] + '" class="' + (r[0] === tpShell ? 'on' : '') + '"><i style="' + tsStyle(r[0]) + '"></i></button>').join('');
  document.body.appendChild(pop); popOff(pop, anchor); try { window.__i18n && window.__i18n.apply(pop); } catch (e) {} lbMore(pop);
  const a = anchor.getBoundingClientRect(), w = pop.offsetWidth; pop.style.left = Math.round(Math.max(8, Math.min(innerWidth - w - 8, a.left + a.width / 2 - w / 2))) + 'px'; pop.style.bottom = Math.round(innerHeight - a.top + 10) + 'px';
  pop.addEventListener('click', (e) => { const b = e.target.closest('[data-pk]'); if (!b) return; e.stopPropagation(); pop.remove(); setTpShell(b.dataset.pk); });
}
function openTtPop(anchor) { let pop = $('lbpop'); if (pop) { pop.remove(); if (pop.dataset.k === 'tt') return; }
  pop = document.createElement('div'); pop.id = 'lbpop'; pop.className = 'lbpop vcpop'; pop.dataset.k = 'tt';
  pop.innerHTML = TT_LIST.map((r) => '<button type="button" data-pk="' + r[0] + '" aria-label="' + r[1] + '" title="' + r[1] + '" class="' + (r[0] === tpType ? 'on' : '') + '"><i style="' + ttStyle(r[0]) + '"></i></button>').join('');
  document.body.appendChild(pop); popOff(pop, anchor); try { window.__i18n && window.__i18n.apply(pop); } catch (e) {} lbMore(pop);
  const a = anchor.getBoundingClientRect(), w = pop.offsetWidth; pop.style.left = Math.round(Math.max(8, Math.min(innerWidth - w - 8, a.left + a.width / 2 - w / 2))) + 'px'; pop.style.bottom = Math.round(innerHeight - a.top + 10) + 'px';
  pop.addEventListener('click', (e) => { const b = e.target.closest('[data-pk]'); if (!b) return; e.stopPropagation(); pop.remove(); setTpType(b.dataset.pk); });
}
function openCdPrPop(anchor) { let pop = $('lbpop'); if (pop) { pop.remove(); if (pop.dataset.k === 'cdpr') return; }
  pop = document.createElement('div'); pop.id = 'lbpop'; pop.className = 'lbpop vcpop'; pop.dataset.k = 'cdpr';
  pop.innerHTML = cdList().map((r) => '<button type="button" data-pk="' + r[0] + '" aria-label="' + r[1] + '" class="' + (r[0] === cdPr ? 'on' : '') + '"><i style="' + cdPrStyle(r[0]) + '"></i></button>').join('');
  document.body.appendChild(pop); popOff(pop, anchor); try { window.__i18n && window.__i18n.apply(pop); } catch (e) {} lbMore(pop);
  const a = anchor.getBoundingClientRect(), w = pop.offsetWidth; pop.style.left = Math.round(Math.max(8, Math.min(innerWidth - w - 8, a.left + a.width / 2 - w / 2))) + 'px'; pop.style.bottom = Math.round(innerHeight - a.top + 10) + 'px';
  pop.addEventListener('click', (e) => { const b = e.target.closest('[data-pk]'); if (!b) return; e.stopPropagation(); const v = b.dataset.pk; pop.remove();
    if (isPh(v) && (!PHU[v] || cdPr === v)) { pdPick(() => { delete cdPrImgs[v]; setCdPr(v); }, v); return; }   /* 빈 칸 = 새 사진, 고른 사진을 다시 누르면 바꾸기 (형 2026-12-08 여러 장) */   /* 내 사진: 사진이 없거나 이미 골랐으면 파일 고르기 */
    setCdPr(v); });
}
/* CD 1 스테빌라이저(누름쇠) 교체 (형 2026-12-06: 카트리지 대신) — CD 2는 누름쇠 없음 */
const STAB_LIST = [['std', 'Standard'], ['black', 'Black'], ['brass', 'Brass']]; /* 형 2026-12-10 스테빌라이저 3개: 'Small magnetic' 뺌, 되살리려면 ['small', 'Small magnetic'] */
function stabSvg(k) { const f = { std: '#c9cbcf', black: '#2a2a2d', brass: '#c9973e', small: '#2a2a2d' }[k] || '#c9cbcf';
  return k === 'small' ? '<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="16" rx="9" ry="2.6" fill="#888"/><path d="M7 15.2v-3.4h10v3.4z" fill="' + f + '"/><ellipse cx="12" cy="11.8" rx="5" ry="1.5" fill="' + f + '" stroke="rgba(255,255,255,.5)" stroke-width=".6"/></svg>'
    : '<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="18" rx="9" ry="2.6" fill="#888"/><path d="M6 17.4v-2.6c0-1 2.6-1.4 2.6-3.2S6 9.4 6 8.4V6.6h12v1.8c0 1-2.6 1.4-2.6 3.2s2.6 2.2 2.6 3.2v2.6z" fill="' + f + '"/><ellipse cx="12" cy="6.6" rx="6" ry="1.7" fill="' + f + '" stroke="rgba(255,255,255,.5)" stroke-width=".6"/></svg>'; }
let cdStab = (() => { try { const v = localStorage.getItem('alListenCdStab'); return STAB_LIST.some((r) => r[0] === v) ? v : 'std'; } catch (e) { return 'std'; } })();
function openStabPop(anchor) { let pop = $('lbpop'); if (pop) { pop.remove(); if (pop.dataset.k === 'stab') return; }
  pop = document.createElement('div'); pop.id = 'lbpop'; pop.className = 'lbpop cartpop'; pop.dataset.k = 'stab';
  pop.innerHTML = STAB_LIST.map((r) => '<button type="button" data-sk="' + r[0] + '" aria-label="' + r[1] + '" class="' + (r[0] === cdStab ? 'on' : '') + '"><i>' + stabSvg(r[0]) + '</i></button>').join('');
  document.body.appendChild(pop); popOff(pop, anchor); try { window.__i18n && window.__i18n.apply(pop); } catch (e) {} lbMore(pop);
  const a = anchor.getBoundingClientRect(), w = pop.offsetWidth; pop.style.left = Math.round(Math.max(8, Math.min(innerWidth - w - 8, a.left + a.width / 2 - w / 2))) + 'px'; pop.style.bottom = Math.round(innerHeight - a.top + 10) + 'px';
  pop.addEventListener('click', (e) => { const b = e.target.closest('[data-sk]'); if (!b) return; e.stopPropagation(); cdStab = b.dataset.sk; try { localStorage.setItem('alListenCdStab', cdStab); } catch (er) {} pop.remove(); });
}
/* CD 케이스 종류 (형 2026-12-06): 쥬얼케이스 / 쥬얼케이스 + 일본반 띠 / 종이 디지팩 — 케이스 바닥일 때만 */
const CASE_LIST = [['jewel', 'Jewel case'], ['obi', 'Jewel case with obi'], ['digipak', 'Digipak'], ['sleeve', 'Paper sleeve']];   /* 종이 슬리브 (형 2026-12-07) */
function caseSvg(k) { if (k === 'sleeve') return '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="14" rx="1" fill="#2f7f8a"/><path d="M4 5h4c-.4 3 1 5 .4 7-.4 2-.8 4-.4 7H4z" fill="#3d97a3"/><rect x="10" y="7.5" width="8.5" height="8.5" fill="#ebe8e0"/><rect x="10.7" y="8.2" width="7.1" height="7.1" fill="#1c2630"/></svg>';
  const b = k === 'digipak' ? '#b9b2a4' : '#c8ccd2';
  return '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="14" rx="1" fill="' + b + '"/>' + (k !== 'digipak' ? '<rect x="4" y="5" width="2" height="14" fill="#333"/>' : '') + '<rect x="' + (k === 'digipak' ? 6 : 8) + '" y="7" width="10" height="10" fill="#6f7f95"/>' + (k === 'obi' ? '<rect x="4" y="5" width="4.5" height="14" fill="#f1efe9"/><rect x="4" y="13" width="4.5" height="3" fill="#b8262a"/>' : '') + '</svg>'; }
let cdCase = (() => { try { const v = localStorage.getItem('alListenCdCase'); return CASE_LIST.some((r) => r[0] === v) ? v : 'jewel'; } catch (e) { return 'jewel'; } })();
function openCasePop(anchor) { let pop = $('lbpop'); if (pop) { pop.remove(); if (pop.dataset.k === 'case') return; }
  pop = document.createElement('div'); pop.id = 'lbpop'; pop.className = 'lbpop cartpop'; pop.dataset.k = 'case';
  pop.innerHTML = CASE_LIST.map((r) => '<button type="button" data-ck2="' + r[0] + '" aria-label="' + r[1] + '" class="' + (r[0] === cdCase ? 'on' : '') + '"><i>' + caseSvg(r[0]) + '</i></button>').join('');
  document.body.appendChild(pop); popOff(pop, anchor); try { window.__i18n && window.__i18n.apply(pop); } catch (e) {} lbMore(pop);
  const a = anchor.getBoundingClientRect(), w = pop.offsetWidth; pop.style.left = Math.round(Math.max(8, Math.min(innerWidth - w - 8, a.left + a.width / 2 - w / 2))) + 'px'; pop.style.bottom = Math.round(innerHeight - a.top + 10) + 'px';
  pop.addEventListener('click', (e) => { const b = e.target.closest('[data-ck2]'); if (!b) return; e.stopPropagation(); cdCase = b.dataset.ck2; try { localStorage.setItem('alListenCdCase', cdCase); } catch (er) {} pop.remove(); });
}
function openCartPop(anchor) { let pop = $('lbpop'); if (pop) { pop.remove(); if (pop.dataset.k === 'cart') return; }
  pop = document.createElement('div'); pop.id = 'lbpop'; pop.className = 'lbpop cartpop'; pop.dataset.k = 'cart';
  const drawCP = () => { pop.innerHTML = CART_LIST.map((r) => '<button type="button" data-ck="' + r[0] + '" aria-label="' + r[1] + '" class="' + (r[0] === lpCart ? 'on' : '') + '"><i>' + cartSvg(r[0]) + '</i></button>').join('') + '<div class="lbh"></div>' + LP_STAB_LIST.map((r) => '<button type="button" data-lsk="' + r[0] + '" aria-label="Stabilizer ' + r[1] + '" class="' + (r[0] === lpStab ? 'on' : '') + '"><i>' + lpStabSvg(r[0]) + '</i></button>').join(''); }; drawCP(); /* 형 2026-12-10: 팁 3 + 스테빌라이저 3, 각각 하나씩 같이 고름 — 고른 스테빌라이저를 다시 누르면 뺌, 창은 안 닫힘 */
  document.body.appendChild(pop); try { window.__i18n && window.__i18n.apply(pop); } catch (e) {} lbMore(pop);
  const a = anchor.getBoundingClientRect(), w = pop.offsetWidth; pop.style.left = Math.round(Math.max(8, Math.min(innerWidth - w - 8, a.left + a.width / 2 - w / 2))) + 'px'; pop.style.bottom = Math.round(innerHeight - a.top + 10) + 'px';
  pop.addEventListener('click', (e) => { const b = e.target.closest('[data-ck],[data-lsk]'); if (!b) return; e.stopPropagation(); if (b.dataset.ck) setLpCart(b.dataset.ck); else setLpStab(b.dataset.lsk); drawCP(); });
  setTimeout(() => { const off = (e) => { if (!pop.contains(e.target) && !anchor.contains(e.target)) { pop.remove(); removeEventListener('pointerdown', off, true); } }; addEventListener('pointerdown', off, true); }, 0); }
function setCdFinish(v) { cdFinish = v === 'black' || v === 'white' ? v : 'steel'; try { localStorage.setItem('alListenCdFin' + cdModel, cdFinish); } catch (e) {} skinDots(); }
// 빈티지 턴테이블 색 (형 2026-11-29): 나무 3 · 상판 2
const CP_DOTS = '<button data-s="red" title="Red" style="--c:#d60f1c"></button><button data-s="orange" title="Orange" style="--c:#e0621a"></button><button data-s="green" title="Green" style="--c:#12803c"></button><button data-s="blue" title="Blue" style="--c:#1568dc"></button><button data-s="clear" title="Clear" style="--c:rgba(255,255,255,.18);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.85)"></button>';
const DJ_DOTS = '<button data-s="black" title="Black" style="--c:#1a1a1c"></button><button data-s="silver" title="Silver" style="--c:#c9ccd1"></button><button data-s="clear" title="Clear" style="--c:rgba(255,255,255,.18);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.85)"></button>';
const VINT_DOTS = '<span class="grp"><button data-w="walnut" title="Walnut" style="--c:#5a3420"></button><button data-w="cherry" title="Cherry" style="--c:#7a2018"></button><button data-w="black" title="Black" style="--c:#1a1a1c"></button><button data-w="bubinga" title="Bubinga" style="--c:#7a2e1c"></button><button data-w="clear" title="Clear" style="--c:rgba(255,255,255,.18);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.85)"></button></span>'   /* 상판 색 고르기 뺌 → 회색 고정 (형 2026-12-07 '크림도 빼서 고정, 헷갈린다') */;
let vwood = (() => { try { const v = localStorage.getItem('alListenVWood'); return v === 'cherry' || v === 'black' || v === 'bubinga' || v === 'clear' ? v : 'walnut'; } catch (e) { return 'walnut'; } /* 메이플 뺌 (형 2026-11-29) */ })();
let vplate = 'grey';   /* 빈티지 상판 = 회색 고정 (형 2026-12-07), 크림 되살리려면 VINT_DOTS 상판 단추와 이 줄 되돌림 */ /* 빈티지 상판 기본 = 회색, 아이폰은 회색 고정 (형 2026-11-30) */
function setVint(k, v) { if (k === 'w') { vwood = v; try { localStorage.setItem('alListenVWood', v); } catch (e) {} } else { vplate = v; try { localStorage.setItem('alListenVPlate', v); } catch (e) {} } skinDots(); }
const DAB_DOTS = '<button data-s="walnut" title="Walnut" style="--c:#5a3420"></button><button data-s="honey" title="Light Wood" style="--c:#c9a074"></button><button data-s="black" title="Black" style="--c:#1a1a1c"></button><button data-s="white" title="White" style="--c:#e8e8e4"></button>'; /* 디지털 라디오 통 색 (형 2026-11-30: 원목 통) */
let dabFin = (() => { try { const v = localStorage.getItem('alListenDabFin'); return ['honey', 'black', 'white'].includes(v) ? v : 'walnut'; } catch (e) { return 'walnut'; } })();
function setDabFin(v) { dabFin = ['honey', 'black', 'white'].includes(v) ? v : 'walnut'; try { localStorage.setItem('alListenDabFin', dabFin); } catch (e) {} skinDots(); }
const TV2_DOTS = '<button data-s="red" title="Walnut · Cream" style="--c:#d7cba8"></button><button data-s="black" title="Walnut · Black" style="--c:#1a1a1c"></button><button data-s="steel" title="Walnut · Steel" style="--c:#c9ccd1"></button>'; /* TV 2 (형 2026-12-02) */
const TV_DOTS = '<button data-s="wood" title="Wood" style="--c:#6b4a33"></button><button data-s="black" title="Black" style="--c:#1a1a1c"></button><button data-s="steel" title="Steel" style="--c:#c9ccd1"></button>'; /* 형 2026-11-30: 나무·검정·스틸·빨강 → 12-07 빨강 뺌 (검정·흰색·나무·스틸만) */
let tvFin = (() => { try { const v = localStorage.getItem('alListenTvFin'); return ['wood', 'black', 'steel'].includes(v) ? v : 'red'; } catch (e) { return 'red'; } })();
function setTvFin(v) { tvFin = ['wood', 'black', 'steel'].includes(v) ? v : 'red'; try { localStorage.setItem('alListenTvFin', tvFin); } catch (e) {} skinDots(); }
/* 색상 세트 6개(형 2026-12-07 오전)는 한 색 모드로 바뀌며 없앰 — 옛 코드: listen.before-mono-1207.js COLOR_SETS */
function skinDots() { const box = $('skins'); const want = deck === 'tv' ? (tvModel === 2 ? 'tv2' : 'tv') : deck === 'dab' ? 'dab' : deck === 'cd' ? 'cd' : T3ON() ? 'tape3' : T2ON() ? 'tape2' : deck === 'tape' || deck === 'radio' ? 'tape' : deck === 'lp' && model === 'vintage' ? 'vint' : deck === 'lp' && model === 'dj' ? 'dj' : deck === 'lp' && model === 'compact' ? 'cp' : 'lp';
  if (box.dataset.k !== want) { box.innerHTML = want === 'tv2' ? TV2_DOTS : want === 'tv' ? TV_DOTS : want === 'dab' ? DAB_DOTS : want === 'cd' ? CD_DOTS : want === 'tape3' ? TAPE3_DOTS : want === 'tape2' ? TAPE2_DOTS : want === 'tape' ? TAPE_DOTS : want === 'vint' ? VINT_DOTS + LBL_DOTS : want === 'dj' ? DJ_DOTS + LBL_DOTS : want === 'cp' ? CP_DOTS + LBL_DOTS : SKIN_HTML + LBL_DOTS; box.dataset.k = want; } if (!box.querySelector('[data-monoopen]')) box.insertAdjacentHTML('afterbegin', MONO_BTN);
  box.querySelectorAll('button[data-lbopen]').forEach((b) => b.setAttribute('style', lblStyle(lpLabel))); box.querySelectorAll('button[data-tune]').forEach((b) => b.setAttribute('style', tuneStyle())); box.querySelectorAll('button[data-cartopen]').forEach((b) => { if (b.dataset.ck !== lpCart) { b.innerHTML = cartSvg(lpCart); b.dataset.ck = lpCart; } }); box.querySelectorAll('button[data-vcopen]').forEach((b) => b.setAttribute('style', vcStyle(lpVc))); box.querySelectorAll('button[data-lid]').forEach((b) => { if (!b.firstChild) b.innerHTML = LID_SVG; }); box.querySelectorAll('button').forEach((b) => b.classList.toggle('on', MONOF() && (b.dataset.s || b.dataset.w || b.dataset.p) ? false /* 통일 중엔 기기 색 표시 안 함 */ : b.dataset.lid ? lpLidOn : b.dataset.tune || b.dataset.lbopen || b.dataset.cartopen || b.dataset.vcopen ? false : b.dataset.w ? b.dataset.w === vwood : b.dataset.p ? b.dataset.p === vplate : b.dataset.s === (deck === 'tv' ? (tvModel === 2 && tvFin === 'wood' ? 'red' : tvModel !== 2 && tvFin === 'red' ? 'wood' : tvFin) : deck === 'dab' ? dabFin : deck === 'cd' ? cdFinish : T3ON() ? tape3Fin : T2ON() ? (tapeFin === 'cream' || tapeFin === 'clear' ? 'walnut' : tapeFin) : deck === 'tape' ? tapeFin : deck === 'radio' ? (tapeFin === 'clear' ? 'walnut' : tapeFin) : model === 'dj' ? djFin : model === 'compact' ? cpFin : skin))); box.querySelectorAll('button[data-monoopen]').forEach((b) => { b.classList.toggle('on', !!monoK); b.style.setProperty('--c', monoK ? MONO_HEX[monoK] : 'transparent'); b.style.color = monoK === 'white' || monoK === 'yellow' ? '#000' : ''; /* 밝은 칩 위 글자는 검정 */ }); monoCss(); }
setSkin(skin);
if (lpLabel !== 'cover') setLpLabel(lpLabel); /* 고른 옛 라벨 다시 불러오기 */ zoeSide();

// TOP 보기 (형 2026-11-28): 왼쪽 정보와 오른쪽 곡목의 윗선 = 턴테이블 윗변, 재생 정보 아랫선 = 턴테이블 아랫변
let alignKey = '';
function alignPanels(L, Rr, W, H) { if (MINI || PHONE) return; // 형 2026-11-28: 어느 보기든 TOP에서 맞춘 높이 그대로 고정
  const T = VIEWS.top, cam = innerWidth > 760 ? renderer.camera({ zoom: 0, az: T.az, el: T.el, pan: [0, 0], al: S.al, distK: T.k, shiftY: T.y, shift: (L - Rr) / W, aspEff: Math.max(0.5, (W - L - Rr) / H) }) : null, info = $('info'), list = $('list');
  let key = '';
  if (cam) {
    const m = cam.vp, H = innerHeight; let y0 = 1e9, y1 = -1e9;
    for (const x of [-0.185, 0.27]) for (const y of [-0.19, 0.19]) for (const z of [-0.022]) {   // TOP에서 본 몸체 윗면 모서리
      const cy = m[1] * x + m[5] * y + m[9] * z + m[13], cw = m[3] * x + m[7] * y + m[11] * z + m[15];
      const sy = (1 - cy / cw) / 2 * H; y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
    }
    key = Math.round(y0) + ',' + Math.round(H - y1);
    if (key !== alignKey) { info.style.top = Math.round(y0) + 'px'; info.style.bottom = Math.round(H - y1) + 'px'; list.style.top = Math.round(y0) + 'px'; list.style.bottom = Math.round(H - y1) + 'px'; for (const id of ['rlist', 'tvlist']) { const rl = $(id); if (rl) { rl.style.top = list.style.top; rl.style.bottom = list.style.bottom; } } }
  } else if (alignKey) { info.style.top = info.style.bottom = list.style.top = list.style.bottom = ''; }
  alignKey = key;
}

// 소리 (형 2026-11-28): ORIGINAL = 음악만 · VINYL = 바늘 닿는 툭, 떼는 틱, 판 잡음을 이 컴퓨터 스피커로 섞음
// 소리 기본값: Atlas는 ORIGINAL, Album Library는 VINYL (형 2026-11-29)
let sndMode = (() => { if (PHONE) return 'orig'; /* 아이폰: 바늘 잡음 장치(WebAudio) 안 씀 — 음악 소리가 끊김 (형 2026-11-30: 눈 버튼 뒤 소리 사라짐) */ try { const v = localStorage.getItem('alListenSound'); return v === 'orig' || v === 'vinyl' ? v : (ATLAS ? 'orig' : 'vinyl'); } catch (e) { return ATLAS ? 'orig' : 'vinyl'; } })();
let AC = null, noiseG = null, wasDown = false;
function audio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return AC; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
  return AC; // 형 2026-11-28: 판 잡음(쉬-, 타닥)은 음악 감상에 방해돼서 뺌 — 툭·틱만 남김
  // 판 잡음 4초짜리 반복: 낮게 깔리는 쉬- 소리 + 가끔 탁탁 먼지 소리
  const sr = AC.sampleRate, len = sr * 4, buf = AC.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch); let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b0 = 0.99765 * b0 + w * 0.099; b1 = 0.963 * b1 + w * 0.2965; b2 = 0.57 * b2 + w * 1.0527; d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.006; } // 쉬- 소리는 아주 작게 (형: 기본잡음 10% 수준)
    const pops = 70 + Math.floor(Math.random() * 30);   // LP 특유의 잔잔한 '타닥': 작고 짧은 알갱이 소리 위주, 가끔 조금 큰 것
    for (let k = 0; k < pops; k++) {
      const at = Math.floor(Math.random() * (len - 200)), big = Math.random() < 0.06, amp = (big ? 0.09 : 0.025) * (Math.random() * 0.7 + 0.3), n = big ? 40 + Math.floor(Math.random() * 40) : 6 + Math.floor(Math.random() * 14), sgn = Math.random() < 0.5 ? -1 : 1;
      for (let j = 0; j < n; j++) d[at + j] += sgn * amp * Math.exp(-j / (n / 4)) * (j < 1 ? 1 : (Math.random() * 2 - 1) * 0.6);
    }
  }
  const src = AC.createBufferSource(); src.buffer = buf; src.loop = true;
  const hp = AC.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 180;
  const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 6000;
  noiseG = AC.createGain(); noiseG.gain.value = 0;
  src.connect(hp); hp.connect(lp); lp.connect(noiseG); noiseG.connect(AC.destination); src.start();
  return AC;
}
/* 효과음 (형 2026-12-04): 소리 조각은 sfx.js, 아이폰도 냄. 음악 소리 요소와는 따로 */
function tapeSnd(kind) { snd(kind, true); }   // 카세트 문·테이프 (형 2026-12-01)
function tickSnd() { snd('lever'); }   // 작은 스위치 딸깍
function powerSnd(on, auto) { const k = deck === 'tv' ? (tvModel === 2 ? 'Tv2' : 'Tv') : deck === 'radio' ? 'Rad' : deck === 'dab' ? 'Dab' : deck === 'tape' && T2ON() ? 'T2' : 'Amp'; snd((on ? 'on' : 'off') + k, auto); }   // 전원: 기기 성격대로
function blip(kind) { // drop = 바늘이 툭, lift = 떼는 틱
  const lv = [0, 0.5, 1, 1.8][sfxLevel()]; if (!lv) return; /* 설정 창 효과음 크기 */ const ac = audio(); if (!ac) return; const t = ac.currentTime;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(kind === 'drop' ? 95 : 160, t); o.frequency.exponentialRampToValueAtTime(kind === 'drop' ? 45 : 90, t + 0.08);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime((kind === 'drop' ? 0.035 : 0.012) * lv, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + (kind === 'drop' ? 0.14 : 0.06));
  o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + 0.2);
  const n = Math.floor(ac.sampleRate * 0.03), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (n / (kind === 'drop' ? 6 : 10)));
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g2 = ac.createGain();
  s.buffer = b; f.type = 'bandpass'; f.frequency.value = kind === 'drop' ? 2200 : 3800; f.Q.value = 0.8; g2.gain.value = kind === 'drop' ? 0.03 : 0.015;
  s.connect(f); f.connect(g2); g2.connect(ac.destination); s.start(t);
}
// 가끔 '탁' 튀는 소리 (형 2026-11-28): 바늘이 판 위에서 돌 때만, 불규칙하게 몇 초~십몇 초마다 하나
let nextPop = 0;
function pop() {
  const ac = audio(); if (!ac) return; const t = ac.currentTime, big = Math.random() < 0.25;
  const n = Math.floor(ac.sampleRate * (big ? 0.006 : 0.003)), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0), sg = Math.random() < 0.5 ? -1 : 1;
  for (let i = 0; i < n; i++) d[i] = (i === 0 ? sg : (Math.random() * 2 - 1) * 0.5) * Math.exp(-i / (n / 4));
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = b; f.type = 'highpass'; f.frequency.value = 900; g.gain.value = (big ? 0.05 : 0.025) * (0.6 + Math.random() * 0.4);
  s.connect(f); f.connect(g); g.connect(ac.destination); s.start(t);
  if (Math.random() < 0.3) setTimeout(() => { if (sndMode === 'vinyl') pop(); }, 1800 + Math.random() * 1800); // 한 바퀴쯤 뒤 같은 자국이 한 번 더
}
function setSnd(m) { sndMode = PHONE ? 'orig' : m === 'vinyl' ? 'vinyl' : 'orig'; try { localStorage.setItem('alListenSound', sndMode); } catch (e) {}
  document.querySelectorAll('#snd button').forEach((b) => b.classList.toggle('on', b.dataset.m === sndMode)); if (sndMode === 'vinyl') audio(); }
// LP / CD 고르기
const BCAST = (d) => d === 'radio' || d === 'dab' || d === 'tv'; /* 기기 두 묶음 (형 2026-12-05 '써보고 판단'): 음악 LP·CD·TAPE / 방송 RADIO·TV — 감상실 안에선 같은 묶음끼리만, 다른 묶음은 메인에서 */
function setDeck(d) { if (!cd || MINI) d = 'lp'; if (d === 'tape' && !tape) d = 'lp'; /* 카세트도 공개 (형 2026-11-29: 숨기지 말고 다 하고 올리기) */ if (d === 'radio' && !radio) d = 'lp'; if (d === 'dab' && !dab) d = 'lp'; if (d === 'tv' && !tvR) d = 'lp'; const was = deck; deck = d === 'cd' || d === 'tape' || d === 'radio' || d === 'dab' || d === 'tv' ? d : 'lp'; { const h = document.documentElement, b = BCAST(deck); h.classList.toggle('grp-b', b); h.classList.toggle('grp-m', !b); } const wasR = was === 'radio' || was === 'dab', isR = deck === 'radio' || deck === 'dab';
  if (deck !== 'tv' && was === 'tv') { tvPower(false); tvInfo(false); if (tvO) tvO.hide(); } if (!isR && wasR) { tuner.power(false); try { window.apAM && window.apAM.stopStation(); } catch (e) {} window.__amSt = null; if (window.__rdRoonStop) window.__rdRoonStop(); radioInfo(false); } /* 나가는 기기 정리 먼저 — Apple Music·Roon 방송도 같이 멈춤 (형 2026-12-08 섞임) */
  if (isR && (!wasR || !radioSaved)) { cdPause(); cdStop = true; radioInfo(true); } if (isR && !wasR) { tuneTo = null; if (tuner.on) tuner.power(false); try { window.apAM && window.apAM.stopStation(); } catch (e) {} window.__amSt = null; if (window.__rdRoonStop) window.__rdRoonStop(); tuner.tune(87.5); tuner.setVol(0.5); try { radioHud(); } catch (e) {} } /* 형 12/11 '라디오 들어가자마자 음악이 확 나와 놀람': 들어오면 조용히 — 바늘은 맨 앞(87.5), 소리는 채널 맞출 때부터, 볼륨은 중간. 라디오↔디지털 오갈 땐 그대로 */ if (deck === 'tv' && (was !== 'tv' || !tvSaved)) { cdPause(); cdStop = true; tvInfo(true); buildStrip(); } /* 들어오는 기기 표시는 나중 (형 2026-11-30: TV·라디오 오가며 제목이 지워지던 것) */ /* TV 정리는 위로 옮김 */
  document.documentElement.classList.toggle('deck-radio', isR); document.documentElement.classList.toggle('deck-tv', deck === 'tv'); if ($('tstrip') && $('tstrip').dataset.k !== stripKey()) buildStrip(); /* 라디오 ↔ 디지털: 방송은 그대로 이어짐 */ try { localStorage.setItem('alListenDeck', deck); } catch (e) {}
  document.documentElement.classList.toggle('deck-cd', deck !== 'lp'); if (typeof skinDots === 'function') skinDots();
  document.documentElement.classList.toggle('deck-cdp', deck === 'cd'); document.documentElement.classList.toggle('deck-tapep', deck === 'tape'); document.documentElement.classList.toggle('deck-tvp', deck === 'tv'); document.querySelectorAll('#deck button, #lpm button, #radm button, #cdm button, #tpm button, #tvm button').forEach((b) => b.classList.toggle('on', b.dataset.vm ? deck === 'tv' && tvModel === +b.dataset.vm : b.dataset.tm ? deck === 'tape' && tapeModel === +b.dataset.tm : b.dataset.cm ? deck === 'cd' && cdModel === +b.dataset.cm : b.dataset.m ? deck === 'lp' && model === b.dataset.m : b.dataset.grp === 'radio' ? deck === 'radio' || deck === 'dab' : b.dataset.d === deck)); /* RADIO 1·2 = 탁상 라디오·디지털 라디오 (형 2026-11-30: 한 칸으로 합침) */
  document.documentElement.classList.toggle('deck-lp', deck === 'lp');
  if (deck === 'tape' && (was !== 'tape' || !tapeDoor.seen)) tapeIntro();
  if (deck === 'cd' && (was !== 'cd' || !cdLoad.seen)) cdIntro();
  if (deck === 'tv' && tvO) tvO.preload();
  if (deck === 'tv' && (was !== 'tv' || !tIntro.seen)) { tIntro.seen = true; tIntro.t0 = performance.now(); tIntro.keep = true; setTimeout(() => { if (deck === 'tv' && !tvS.on && tIntro.keep) powerSnd(true, true); }, 300); }
  if (deck === 'dab' && (was !== 'dab' || !dIntro.seen)) { dIntro.seen = true; dIntro.t0 = performance.now(); dIntro.keep = true; setTimeout(() => { if (deck === 'dab' && !tuner.on && dIntro.keep) powerSnd(true, true); }, 60); }
  if (deck === 'radio' && (was !== 'radio' || !rIntro.seen)) { rIntro.seen = true; rIntro.t0 = performance.now(); rIntro.keep = true; setTimeout(() => { if (deck === 'radio' && !tuner.on && rIntro.keep) powerSnd(true, true); }, 60); } /* 장면 뒤에도 불은 켜 둠 (형 2026-12-01: 불만 켜 둠, 소리는 밀대로) */
  if (deck === 'lp' && (was !== 'lp' || !lpLoad.seen)) { lpLoad.seen = true; const w = where(); if (!(w && now.state === 'playing')) lpLoad.t0 = performance.now(); }
  if (deck !== 'lp') { const w = where(); cdStop = !(w && now.state === 'playing'); }
  else { const w = where(); if (w && now.state === 'playing') { parked = false; power = true; } else { parked = true; power = false; } }
  if (!PHONE && !MINI && was && was !== deck) { setView('free'); if (camT) { S.az = camT.az; S.el = camT.el; camT = null; } } /* 데스크탑: 기기를 바꾸면 늘 FREE 처음 화면 (형 2026-12-04) */
  else { const on = document.querySelector('#views button[data-v].on'); const cur = on ? on.dataset.v : 'free'; if (cur !== 'free' && (deck === 'tv') !== /^tv_/.test(view || '')) setView(cur); else if (cur === 'free' && deck === 'tv' && was !== 'tv') camT = TV_FREE; else if (cur === 'free' && was === 'tv' && deck !== 'tv') camT = { az: VIEWS.front.az, el: VIEWS.front.el }; } /* TV에서 나가면 FREE 높이를 기본으로 */ /* TV ↔ 다른 기기: 같은 버튼의 그 기기 각도로 */
  const h = document.querySelector('.help'); if (h) h.textContent = deck === 'tv' ? 'Red button: on/off · Silver button: next video · Top dial: tap for next channel, drag or scroll to step · Bottom dial: drag or scroll for volume · Or pick a channel from the list' : deck === 'dab' ? '⏻ power · ■ stop · ◀ ▶ previous/next station · Turn the big knob or scroll for volume · Or pick a station from the list' : deck === 'radio' ? 'VOLUME slider: slide right to turn on and raise, far left turns off · TUNING wheel: swipe to find stations · ◀ ▶: previous/next station · Or pick a station from the list' : deck === 'cd' ? (h.dataset.cd || '') : deck === 'tape' ? 'Top buttons: ◀◀ previous · ▶❚❚ play/pause · ■ stop · ▶▶ next · Slider under the door: right for louder, left for softer · Door: tap to open, tap the tape to remove it, tap the empty door to insert and close' : (h.dataset.lp || h.textContent); }
{ const h = document.querySelector('.help'); if (h) { h.dataset.lp = h.textContent; h.dataset.cd = 'Top buttons: ◀◀ previous · ▶❚❚ play/pause · ■ stop · ▶▶ next · Tap the disc to play/pause · Drag the front knob right for louder, left for softer'; } }

if (!PHONE && $('mdl')) { const one = $('one'); for (const id of ['lpm', 'radm', 'cdm', 'tpm', 'tvm']) if ($(id)) $('mdl').insertBefore($(id), one); } /* 데스크탑: 모델 1·2를 기기 칸에서 떼어 '모델' 칸으로 (형 2026-12-01) — 아이폰은 세로 막대 그대로 */
if (!PHONE && !MINI && $('mdl')) { /* 데스크탑 (형 2026-12-03): 윗줄은 고정, 누른 기기 바로 아래에 두 모델 아이콘 — 옆에 멀리 있던 1·2는 못 알아봄 */
  const mp = document.createElement('div'); mp.className = 'mpill'; $('views').appendChild(mp); let mk = '';
  const sync = () => { const on = [...document.querySelectorAll('#deck > button.on')].find((b) => b.offsetWidth); if (!on) { mp.style.display = 'none'; return; }
    const id = { lp: 'lpm', cd: 'cdm', tape: 'tpm', radio: 'radm', dab: 'radm', tv: 'tvm' }[on.dataset.grp || on.dataset.d], bs = id ? [...document.querySelectorAll('#' + id + ' button')] : [];
    const k = id + bs.map((b) => b.classList.contains('on') ? 1 : 0).join('') + on.offsetLeft; if (k === mk) return; mk = k; mp.style.display = bs.length > 1 ? '' : 'none';
    mp.innerHTML = bs.map((b, i) => '<button type="button" data-i="' + i + '" aria-label="Model ' + (i + 1) + '" title="' + (b.title || '') + '" class="' + (b.classList.contains('on') ? 'on' : '') + '"><b class="mpn">' + (i + 1) + '</b></button>' /* 형 2026-12-11 '아이폰처럼 동그라미 안 숫자': 모델이 늘어도 그림 없이 1·2·3… (그림 micSvg는 남겨 둠) */).join(''); mp.dataset.id = id;
    const V = $('views').getBoundingClientRect(), B = on.getBoundingClientRect(); mp.style.left = Math.max(8 - V.left, B.left - V.left) + 'px'; /* 형 2026-12-11 'LP 쪽부터': 고른 기기 단추 왼쪽 끝에서 시작 (예전: 가운데 맞춤) */ };
  mp.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); const o = document.querySelectorAll('#' + mp.dataset.id + ' button')[+b.dataset.i]; if (o) o.click(); setTimeout(sync, 30); });
  $('deck').addEventListener('click', () => setTimeout(sync, 30)); addEventListener('resize', () => { mk = ''; sync(); }); setInterval(sync, 400); sync(); }
for (const id of ['deck', 'mdl']) if ($(id)) $(id).addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b.closest('#one')) return; e.stopPropagation(); // 기기 섬 (형 2026-11-29): LP(1·2) · CD · TAPE · (아이폰) 표지
  if (b.id === 'dcov') { try { localStorage.setItem('atlasDeckMode', 'cover'); AP() && AP().postMessage({ alDeckCover: true }, O); } catch (x) {} return; }
  if (b.dataset.vm) { setTvModel(+b.dataset.vm); setDeck('tv'); if (!PHONE && !view) camT = TV_FREE; /* 데스크탑: TV 1↔2 바꾸면 그 모델 정면으로 */ } else if (b.dataset.tm) { const ch = deck === 'tape' && tapeModel !== +b.dataset.tm; setTapeModel(+b.dataset.tm); setDeck('tape'); if (ch) tapeIntro(); /* 모델 바꿔도 시작 장면 */ } else if (b.dataset.cm) { setCdModel(+b.dataset.cm); setDeck('cd'); } else if (b.dataset.m) { setModel(b.dataset.m); setDeck('lp'); } else if (b.dataset.d) setDeck(b.dataset.d);
  try { localStorage.setItem('atlasDeckMode', deck); } catch (x) {} });
$('snd').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setSnd(b.dataset.m); });
document.querySelectorAll('#snd button').forEach((b) => b.classList.toggle('on', b.dataset.m === sndMode));
addEventListener('pointerdown', () => { if (sndMode === 'vinyl') audio(); }, { capture: true }); // 브라우저는 클릭이 있어야 소리를 낼 수 있음
function soundTick() { if (MINI || deck !== 'lp') return;
  const [x, y] = stylusXY(S.al), onDisc = Math.hypot(x, y) < R_DISC && Math.hypot(x, y) > R_LABEL, down = onDisc && S.zt < 4e-4;
  if (down && !wasDown) hap(3);   /* 바늘이 판에 닿는 순간 툭 (햅틱, 앱에서만) */
  if (sndMode === 'vinyl' && AC && !AM) { /* Apple Music 곡엔 LP 잡음·바늘 소리 안 얹음 (형 2026-12-07, 약관 확인 전) */
    if (down && !wasDown) blip('drop'); else if (!down && wasDown) blip('lift');
    const nowMs = Date.now(); if (!down || (S.spd || 0) < 0.8) nextPop = 0; else if (!nextPop) nextPop = nowMs + 3000 + Math.random() * 9000; else if (nowMs > nextPop) { pop(); nextPop = nowMs + 3000 + Math.random() * 14000; }
    if (noiseG) noiseG.gain.setTargetAtTime(down ? 0.6 * Math.min(1, S.spd || 0) : 0, AC.currentTime, 0.05);
  } else if (noiseG && AC) noiseG.gain.setTargetAtTime(0, AC.currentTime, 0.05);
  wasDown = down;
}

// ---------- frame loop ----------
let last = performance.now(), frame = 0;
let miniPaused = false; if (MINI) addEventListener('message', (e) => { if (e.data && e.data.alMini) miniPaused = e.data.alMini === 'pause'; }); // 메인 칸이 화면 밖이면 그리기 쉼
let lastDraw = 0, snapReq = null;   /* 잠금화면 그림: 다 그린 바로 그 순간 화면을 찍음 */
function tick() {
  requestAnimationFrame(tick);
  if (miniPaused) { last = performance.now(); return; }
  if (PHONE) { const n = performance.now(); if (n - lastDraw < 31) return; lastDraw = n; } // 아이폰: 초당 30장만 (120Hz 화면에서 너무 무거워 손가락이 늦게 따라옴)
  const t = performance.now(), dt = Math.min(0.1, (t - last) / 1000); last = t;
  if (monoK === 'cycle') { MONOS.cycle = cycNow(Date.now()); if (t - cycCss > 250) { cycCss = t; monoCss(); } }   /* 색 흐름: 매 장면 색 새로, 아래 단추 줄 색은 0.25초마다 */
  if (window.__ppSnap) window.__ppSnap();
  S.zoom += (S.zoomT - S.zoom) * 0.12;
  { const v = volInfo(); if (v && !volLoop && Date.now() > volHoldTill && !(drag && drag.type === 'fader')) vol = (v.value - v.min) / (v.max - v.min);
    const ty = vol == null ? 0 : (FAD.lo + 0.008 + vol * (FAD.hi - FAD.lo - 0.016)) - FAD.y0; S.faderY = S.faderY == null ? ty : S.faderY + (ty - S.faderY) * Math.min(1, dt * 12); }
  { const PB = ({ lp: 0.76, cd: 0.80, tape: 0.66, radio: 0.60, tv: 0.62 }[deck] || 0.72), FX = PHONE && view && window.__focusOf ? ((window.__viewSaved && window.__viewSaved()) || window.__focusOf()) : null;   /* 저장한 고정 각도가 있으면 그 위치·크기 */ if (FX && pinchK >= 0.95 && !vMoved) S.pan = [S.pan[0] + (FX[0] - S.pan[0]) * 0.12, S.pan[1] + (FX[1] - S.pan[1]) * 0.12]; /* 아이폰 고정 각도(FRONT·TOP·R45·L45)도 조작부 크기로 (형 2026-12-02: 쥐똥만큼 작음) */
    const f0 = FX ? { k: PB * FX[2] * (/45$/.test(view || '') ? 1.15 : 1) /* 비스듬하면 폭이 넓어져 조금 뒤로 */, y: deck === 'cd' ? 0.06 : 0.02 } : VIEWS[view] || (PHONE ? { k: PB * freeK, y: deck === 'cd' ? 0.06 : 0.02 } : { k: FREE.k * freeK, y: FREE.y }), /* 아이폰 FREE: 화면에 꽉 차게 */ PH = !MINI && (innerWidth <= 760 || PHONE), /* 아이폰 가로(폭 844)도 휴대폰 규칙 */ f = PH ? { k: f0.k * (innerWidth < innerHeight ? 1.08 : 1.1 * (window.__landK || (window.__landKOf ? window.__landKOf() : 1.3)) /* 아이폰 사파리 가로는 주소·탭 막대 때문에 높이가 290pt뿐 → 더 뒤로 (2026-12-02 시뮬레이터) */ /* 가로: 높이가 모자라니 조금 뒤로 (형 2026-12-02) */) /* 세로: 기기를 최대한 크게 (형 2026-12-02: 위가 주인공) */ * (view ? pinchK : 1), y: innerWidth < innerHeight ? f0.y + 0.18 /* 아래 판이 두 줄로 낮아져 기기를 가운데로 (형 2026-12-03) */ : f0.y + (PHONE ? (window.__landY ?? (window.__landYOf ? window.__landYOf() : 0.03)) : -0.06) /* 세로: 기기를 위쪽 3분의 1에 (형 2026-12-02) */ } : view && pinchK !== 1 ? { k: f0.k * pinchK, y: f0.y } : f0; S.distK = S.distK == null ? f.k : S.distK + (f.k - S.distK) * 0.12; S.shiftY = S.shiftY == null ? f.y : S.shiftY + (f.y - S.shiftY) * 0.12; } // 휴대폰: 기계 전체가 화면 폭에 들어오게 조금 멀리, 위 정보 아래로
  if (camT) { S.az += (camT.az - S.az) * 0.12; S.el += (camT.el - S.el) * 0.12; if (Math.abs(camT.az - S.az) < 1e-3 && Math.abs(camT.el - S.el) < 1e-3) { S.az = camT.az; S.el = camT.el; camT = null; } }
  const w = where(), playing = !!w && now.state === 'playing';
  sideSync(); /* 형 2026-12-09 '면이 끝나고 판이 뒤집히기 전 1~2초 다음 곡이 나왔다 사라짐': Roon은 면 마지막 곡이 끝나기 1초 전에 미리 멈추고 뒤집기 */
  if (w && rec && !flip && !cue && !now.local && sideOn() && now.state === 'playing' && now.length > 5) { /* 형 12/11 '또 A면 끝나고 B면 곡이 짧게 나왔다 뒤집힘': 12/9 고친 건 Roon만이었음 → Apple Music·데모도 면 끝에서 미리 멈춤 */ const last = (rec.off || 0) + rec.tr.length - 1, sk = (now.seek || 0) + (Date.now() - (nowAt || Date.now())) / 1000;
    if (w.idx === last && album && album.tracks && last + 1 < album.tracks.length && sideOf(last + 1) !== lpSide && sk >= now.length - (AM ? 1.5 : DEMO ? 0.45 : 1.2)) { /* Apple Music은 우리 연결 코드(am-shim)가 곡 끝 1초 전에 다음 곡으로 넘겨서, 그보다 먼저(1.5초 전) 멈춰야 함 — 형 12/11 '똑같아, B면 0:02 재생되고 뒤집힘' */ post('/rl/control', { action: 'pause', zone: now.selected || now.zone || '' }); now.state = 'paused'; flipNext = true; startFlip(sideOf(last + 1), last + 1); } }
  if (deck === 'tape' && tape && tape.setSide) { const k = sideList() ? sideK(album.tracks) : 0; tape.setSide(k && w && w.idx >= k ? 'B' : 'A'); } /* 카세트 라벨 A·B: 지금 곡의 면 */ if (w && rec && !flip && !cue && sideOn() && sideOf(w.idx) !== lpSide) { if (performance.now() - sideAt < 4000) { lpSide = sideOf(w.idx); sideSync(); } else if (now.state === 'playing' && !hold && performance.now() - flipEnd > 8000) { if (!sideMis) sideMis = performance.now(); else if (performance.now() - sideMis > 2500) { sideMis = 0; startFlip(sideOf(w.idx), w.idx); } } } else sideMis = 0; /* 형 2026-12-09 'A·B 같은 곡끼리 배틀': 면이 다르다는 신호가 2.5초 이어질 때만, 뒤집고 8초 안엔 다시 안 뒤집음 */ /* 멈춰 있으면 손으로 뒤집은 면 그대로 */ /* A면이 끝나 B면 곡이 시작되면 판 뒤집기 (막 올린 판·멈춘 상태면 그냥 그 면으로) */
  // 판 회전 (형 2026-11-28): 바늘을 들어도 계속 돌고, 거치대에 올리거나 멈춘 상태면 천천히 멈춤 · 재생하면 천천히 올라옴
  const spinOn = power;
  S.spd = S.spd == null ? (spinOn ? 1 : 0) : S.spd + ((spinOn ? 1 : 0) - S.spd) * Math.min(1, dt * (spinOn ? 1.6 : 0.45));
  if (flip) S.spd = Math.max(0, S.spd - dt * 0.9); /* 뒤집을 땐 판이 빨리 멈춤 */
  S.motor = S.spd > 0.02; S.thp += W33 * S.spd * dt;
  if ((lpLabel.startsWith('zoe-') || lpVc.startsWith('zoe-')) && S.spd > 0.9) { if (S.zB == null) { S.zB = S.thp; S.zT = 0; } S.zT += dt; const zp = Math.floor(S.zT * 12), zn = (lpVc.startsWith('zoe-') ? lpVc : lpLabel) === 'zoe-sax' ? 16 : 12; /* 색소폰은 16명 → 한 장에 1/16 바퀴 */ S.thp = S.zB + (zp % zn) * TAU / zn + S.zT * ((lpVc.startsWith('zoe-') ? lpVc : lpLabel) === 'zoe-neon' || (lpVc.startsWith('zoe-') ? lpVc : lpLabel) === 'zoe-lotus' ? 0 : 0.5); } else S.zB = null;   /* 착시 라벨 (형 12/12): CD 착시와 같은 방식 */
  if (cue && cue.end && performance.now() - cue.t0 > cue.end + 1500) { apT('cue watchdog'); cue.land ? cue.land() : (cue = null); }   /* 움직임이 끊겨 공중에 멈췄으면 내려앉힘 */
  if ((!drag || drag.type !== 'arm') && !cue) {
    let target = restA(), down = false;
    if (parked) { S.al += (restA() - S.al) * Math.min(1, dt * 3); S.zt += (5e-3 - S.zt) * Math.min(1, dt * 4); } else {
    if (hold && (Date.now() > hold.until || (w && w.idx === hold.idx && now.state === 'playing' && Date.now() - nowAt < 1500 && (!(hold.frac > 0.02) || Math.abs(w.frac - hold.frac) < 0.03 + (Date.now() - (hold.okAt || Date.now())) / 1000 / (w.len || 1e9))))) {   /* 형 12/10 '3악장으로 갔는데 앞으로 돌아왔다 다시 제자리': Roon이 옛 위치를 한 번 더 알려 주는 일 → 서로 다른 두 번의 알림이 맞아야 놓음 */
      if (Date.now() > hold.until || (hold.okN || 0) >= 1 && nowAt !== hold.okNow) { apT('hold off ' + JSON.stringify(w)); hold = null; } else if (nowAt !== hold.okNow) { hold.okN = (hold.okN || 0) + 1; hold.okNow = nowAt; hold.okAt = hold.okAt || Date.now(); } }
    else if (hold && hold.okN && w && Date.now() - nowAt < 1500) { apT('hold reset ' + JSON.stringify(w)); hold.okN = 0; hold.okAt = 0; }
    if (w && rec && rec.tr[w.idx - (rec.off || 0)] && !hold) { const tr = rec.tr[w.idx - (rec.off || 0)]; target = alphaForRadius(grooveRadius(rec.rec.rTab, tr.theta0 + w.frac * (tr.theta1 - tr.theta0))); down = true; }
    else if (hold) { target = hold.al != null ? hold.al : S.al; down = true; }
    S.al += (target - S.al) * Math.min(1, dt * 3); S.zt += ((down ? 0 : 5e-3) - S.zt) * Math.min(1, dt * 4); }
  }
  // 메인 칸 각도는 고정 (형 2026-11-29: 돌면 정신 사나움)
  if (PHONE && document.documentElement.classList.contains('pt') !== innerHeight > innerWidth) document.documentElement.classList.toggle('pt', innerHeight > innerWidth); /* 돌림 신호를 놓쳐도 매 장면 맞춤 */
  if (!moodDeck()) moodOff();
  const cRect = PHONE ? canvas.getBoundingClientRect() : null, W = cRect && cRect.width > 0 ? cRect.width : innerWidth, H = cRect && cRect.height > 0 ? cRect.height : innerHeight /* 아이폰: 실제 캔버스 크기로 (주소창이 들고 날 때 innerWidth/Height와 어긋나 기기가 밀리던 것 — 코덱스 검사, 2026-12-02) */, L = MINI ? innerWidth * 0.26 : PHONE && innerWidth > innerHeight ? safeL() /* 아이폰 가로: 카메라 구멍만큼 비킴 (2026-12-02 시뮬레이터) */ : jkFloor() ? W * 0.24 /* 바닥 재킷: 왼쪽에 재킷 자리 */ : !PHONE && innerWidth > 760 ? $('info').getBoundingClientRect().right + 20 : 0, Rr = MINI ? 0 : jkFloor() && (PHONE || innerWidth <= 760) ? 40 /* 형 2026-12-10 '오른쪽 목록 그대로': 데스크탑은 바닥 재킷이어도 곡 목록 자리 비킴 */ : PHONE && innerWidth > innerHeight && $('pp') ? W - $('pp').getBoundingClientRect().left + 10 /* 아이폰 가로: 오른쪽 타일판만큼 비킴 (형 2026-12-06: 집중 모드 취소, 되돌림) */ : !PHONE && innerWidth > 760 ? W - $(deck === 'tv' && $('tvlist') ? 'tvlist' : RAD() && $('rlist') ? 'rlist' : 'list').getBoundingClientRect().left + 20 : 0;
  soundTick();
  alignPanels(L, Rr, W, H); // 그리기 전에: TOP 카메라로 잠깐 계산
  if (deck === 'tv' && tvR) { const b = tvS.on ? (Date.now() - tvS.bootAt) / 700 : 0, pl = !!(tvO && tvO.playing), ti = tvIntroAt(); /* 켜면 가로줄이 펴지고, 영상이 잡히기 전엔 눈발 */
    try { tvR.draw({ mono: MONO(), toon, finish: MONOF() ? 'black' : tvModel !== 2 && tvFin === 'red' ? 'wood' /* TV 1 빨강은 뺌 → 나무 */ : tvFin, ch: tvS.ch, nch: TVCH.length || 10, vol: tvS.vol, boot: ti ? ti.boot : b > 0 && b < 1 ? b : 0, snow: tvS.on && b >= 1 && !pl && !tvDead() ? 0.7 : 0, test: ti ? ti.test : tvS.on && b >= 1 && !pl && tvDead() ? 1 : 0, /* 영상 뜨기 전엔 눈발, 채널이 안 나올 때만 화면조정 (형 2026-11-30) */ press: tvPress && Date.now() < tvPress.until ? tvPress.i : -1, on: tvS.on || !!(ti && (ti.boot || ti.test)), play: pl && tvS.on, icon: tvModel === 2 && !tvS.on ? 1 : 0,
      distK: (S.distK || 1) * (PHONE ? 0.97 : innerWidth <= 760 ? 0.7 : 0.6) / 0.693 * 1.27 * (tvModel === 2 ? 1.19 / 0.85 / 1.05 : 1) /* → 15% 작게 → 5% 크게 */ /* TV 2: TV 1과 같은 화면 폭으로 (형 2026-12-02: TV는 화면이 중요해서 크게) */ /* TV 2는 다리 포함 높아서 조금 뒤로 */ /* 아이폰: 데스크탑 확대와 따로, 대신 위 글자를 줄임 (형 2026-11-30) */ /* 형 2026-11-30: 10% → 20% → 20% 크게 → 10% → 5% 작게 */ * (TV2L() ? 1.12 : 1), shiftY: (S.shiftY || 0) - (TV2L() ? 0.17 : 0) /* 형 12/11 'TV2 로고 안 겹치게 조금 내려': 아이폰 가로에서 TV 2만 내리고 12% 작게 */, pan: S.pan, az: S.az, el: S.el, shift: (L - Rr) / W, aspEff: Math.max(0.5, (W - L - Rr) / H) }); } catch (e) { const em = String(e && e.stack || e); if (!frame || em !== window.__drawErr) { window.__drawErr = em; console.error(e); try { apT('draw err ' + em.slice(0, 300)); } catch (x) {} } }
    if (tvO) { tvO.clip(tvR._clip || (tvR._clip = tvR.screenClip())); const q = tvR.screenCorners().map(cdToScreen), E = tvR.cam && tvR.cam.eye, C = tvR.screenCorners().reduce((a, p) => a.map((v, k) => v + p[k] / 4), [0, 0, 0]), V = E ? [E[0] - C[0], E[1] - C[1], E[2] - C[2]] : [0, -1, 0], face = -V[1] / (Math.hypot(...V) || 1); /* 화면을 얼마나 정면에서 보나 (1 = 정면) */
      tvUiTick(q.every(Boolean) && face > 0.34 ? q : null);
      tvO.place(q.every(Boolean) ? q : null, tvS.on && b >= 1 && face > 0.34); } /* 70° 넘게 비스듬하면 영상 숨김: 겹쳐 얹은 영상이 몸통을 뚫고 보이던 것 (형 2026-11-30) */
    if (moodDeck()) ampBloom(); if (frame++ % 15 === 0) hud(); return; }
  if (deck === 'dab' && dab) { tuner.tick(); const s = tuner.station(); /* 디지털 화면: 방송국·주파수·곡 제목 */
    const di = dabIntroAt(); let xi = null; try { xi = window.__rdExtInfo && window.__rdExtInfo(); } catch (e) {}
    try { dab.draw({ mono: MONO(), toon, lit: di ? di.lit : null, ant: antA('dab', dab), antExt: antSt.dab.ext, finish: MONOF() ? 'black' : dabFin, on: tuner.on || !!xi, vol: xi ? xi.vol : tuner.on ? tuner.vol : 0, press: dPress && Date.now() < dPress.until ? dPress.i : -1, disp: xi ? { msg: di ? di.msg : '', on: true, name: xi.name, freq: '', title: xi.title, note: '' } : { msg: di ? di.msg : '', on: tuner.on, name: s ? s.name : 'FM ' + tuner.f.toFixed(1), freq: tuner.f.toFixed(1), title: tuner.on && !tuner.hold && s && tuner.sig >= 0.5 ? (tuner.title || '') : '', note: tuner.on ? (tuner.hold ? '■ Paused' : s && tuner.sig < 0.5 ? 'Connecting' : 'VOL ' + Math.round(tuner.vol * 100)) : '' }, /* 형 12/11: Roon·Apple 방송 중이면 화면에 그 방송·곡 */
      distK: (S.distK || 1) * (PHONE ? 0.8 : innerWidth <= 760 ? 0.7 : 0.6) / 0.693 * 0.95, shiftY: S.shiftY || 0, pan: S.pan, az: S.az, el: S.el, shift: (L - Rr) / W, aspEff: Math.max(0.5, (W - L - Rr) / H) }); } catch (e) { const em = String(e && e.stack || e); if (!frame || em !== window.__drawErr) { window.__drawErr = em; console.error(e); try { apT('draw err ' + em.slice(0, 300)); } catch (x) {} } }
    if (moodDeck()) ampBloom(); if (frame++ % 15 === 0) hud(); return; }
  if (deck === 'radio' && radio) { tuner.tick(); S.rGlow = (S.rGlow || 0) + ((tuner.on || rIntro.keep || (window.__amSt && window.__amSt.id === 'disc') /* 형 12/12 'Discovery는 불이 항상 꺼져 있어' */ ? 1 : 0) - (S.rGlow || 0)) * Math.min(1, dt * 2.5); S.rSig = (S.rSig || 0) + (tuner.sig - (S.rSig || 0)) * Math.min(1, dt * 6); /* 전구는 천천히 켜지고 꺼짐 */ const ri = radioIntroAt(); if (ri) { S.rGlow = ri.glow; S.rSig = ri.sig; }
    try { radio.draw({ mono: MONO(), toon, ant: antA('radio', radio), antExt: antSt.radio.ext, finish: MONOF() ? 'grey' : tapeFin === 'clear' ? 'walnut' : tapeFin /* 투명은 TAPE 1만 */, f: ri ? ri.f : tuner.f, vol: tuner.vol, /* 형 12/11 '볼륨 50이랬는데 끝에 가 있네': 전원 단추가 따로라 꺼져 있어도 밀대는 제 자리 */ press: rPress && Date.now() < rPress.until ? rPress.i : -1, on: tuner.on, glow: S.rGlow, sig: S.rSig, distK: (S.distK || 1) * (PHONE ? 0.8 : innerWidth <= 760 ? 0.7 : 0.6) / 0.693 * 1.22, shiftY: S.shiftY || 0, pan: S.pan, az: S.az, el: S.el, shift: (L - Rr) / W, aspEff: Math.max(0.5, (W - L - Rr) / H) }); } catch (e) { const em = String(e && e.stack || e); if (!frame || em !== window.__drawErr) { window.__drawErr = em; console.error(e); try { apT('draw err ' + em.slice(0, 300)); } catch (x) {} } }
    if (moodDeck()) ampBloom(); if (frame++ % 15 === 0) hud(); return; }
  if (deck !== 'lp') { // CD·카세트: 재생 중이면 판이 돌고(천천히 올라오고 천천히 멈춤), 앞 창에 곡 번호·시간
    const pl = (!!w && now.state === 'playing') || WALK; if (pl) cdStop = false;   /* 걷는 사람 시험: 곡 없어도 판이 돎 (형 12/12 '플레이곡이 없어서 테스트를 못해') */
    S.cdSpd = (S.cdSpd || 0) + ((pl ? 1 : 0) - (S.cdSpd || 0)) * Math.min(1, dt * (pl ? 1.4 : 0.6)); S.cdTh = (S.cdTh || 0) + TAU * CD_RPS * S.cdSpd * dt; S.cdSmear = TAU * CD_RPS * S.cdSpd / 13;
    if ((WALK || (pl && cdPr.startsWith('g-zoe-'))) && pl && S.cdSpd > 0.9) { /* 걷는 사람 (형 12/12 '간지러운 느낌' → 1초 60동작은 너무 빨랐음): 동작은 1초 12장 = 한 걸음 주기 1초, 판은 동작이 바뀔 때마다 정확히 한 칸(30°) 건너뛰고 + 걷는 속도로 천천히 시계 방향으로 흘러감 = 사람들이 둘레를 따라 걸어감 */ S.wT = (S.wT || 0) + dt; const wp = Math.floor(S.wT * (window.__walkFps || 12)); S.cdTh = (wp % (cdPr === 'g-zoe-sax' ? 16 : 12)) * TAU / (cdPr === 'g-zoe-sax' ? 16 : 12) + S.wT * (window.__walkDrift != null ? window.__walkDrift : WALKQ === '6' || WALKQ === '7' || WALKQ === '8' || cdPr === 'g-zoe-neon' || cdPr === 'g-zoe-lotus' ? 0 : 0.5); S.cdSmear = 0; }
    const n = album ? album.tracks.length : 0, msg = cdMsg && Date.now() < cdMsg.until ? cdMsg.t : (!n ? (deck === 'tape' ? 'NO TAPE' : 'NO DISC') : '');
    if (deck === 'cd') { const tot = album ? album.tracks.reduce((a, t) => a + (Number(t.secs || t.d) || 0), 0) : 0; const cdd = msg ? { msg } : w && !cdStop ? { state: pl ? 'play' : 'pause', track: w.idx + 1, time: fmt(w.pos) } : { state: 'stop', track: 0, tracks: n, total: tot ? fmt(tot) : '' }; if (cd3) cd3.setDisplay(cdd, album ? album.title : ''); if (cd2) cd2.setDisplay(cdd, album && album.title); cd.setDisplay(msg ? { msg } : w && !cdStop ? { state: pl ? 'play' : 'pause', track: w.idx + 1, time: fmt(w.pos) } : { state: 'stop', track: 0, tracks: n, total: tot ? fmt(tot) : '' }); } /* 멈춤: 전체 곡 수 · 전체 시간 (형 2026-11-30) */
    const v01 = vol == null ? 0.5 : vol;
    if (deck === 'tape') { const len = Number(now && now.length) || 0, q = n && w ? Math.min(1, (w.idx + (len ? w.pos / len : 0)) / n) : 0, A = TAPE.PACK1 ** 2 - TAPE.PACK0 ** 2;
      const rl = Math.sqrt(TAPE.PACK0 ** 2 + A * (1 - q)), rr = Math.sqrt(TAPE.PACK0 ** 2 + A * q); // 테이프는 같은 빠르기 → 적게 감긴 릴이 더 빨리 돎
      { const T = tapeDoor; if (pl && !tapeReady() && !T.shut) { T.open = true; T.has = true; T.shut = true; } if (T.shut && T.l < 0.01) { T.shut = false; T.open = false; } /* 목록에서 틀면 테이프 넣고 닫힘 */
        const dg = T.open ? 1 : 0, lg = T.has ? 0 : 1, mv = (v, g, s) => v + Math.max(-s, Math.min(s, g - v)); T.d = mv(T.d, dg, dt / 0.6); /* 문 0.6초 */
        if (T.d > 0.95) T.l = mv(T.l, lg, dt / 0.85); 
        if (T._pd != null) { if (T._pd === 0 && T.d > 0) tapeSnd('unlatch'); else if (T._pd < 1 && T.d >= 1) tapeSnd('open'); else if (T._pd > 0 && T.d <= 0) tapeSnd('close');
          if (T._pl > 0 && T.l <= 0) tapeSnd('seat'); else if (T._pl === 0 && T.l > 0) tapeSnd('eject'); }
        T._pd = T.d; T._pl = T.l; }   /* 움직임에 맞춰 소리 (형 2026-12-01: 문 열림·닫힘, 테이프 넣고 뺄 때) */ /* 테이프 0.85초 (형 2026-12-01: 1.2초는 느림) — 일정하게 움직이고 높이는 제곱이라 내려앉을 때 천천히 (형 2026-12-01: 너무 빠름) */
      S.tl = (S.tl || 0) + 0.9 * S.cdSpd * dt * 0.02 / rl; S.tr = (S.tr || 0) + 0.9 * S.cdSpd * dt * 0.02 / rr;
      tape.setDisplay(msg ? { msg } : w && !cdStop ? { state: pl ? 'play' : 'pause', track: w.idx + 1, time: fmt(w.pos) } : { state: 'stop', track: 0, tracks: n });
      if (T2ON()) { if (pl && tape2S.off) tape2S.off = false; /* 목록에서 틀면 전원 켜짐 */
        { const lv = !tape2S.off ? vuLv() : null, toU = (r) => { const db = 20 * Math.log10(Math.max(1e-5, r)) + 22, P = [[-20, 0], [-10, 0.22], [-7, 0.34], [-5, 0.45], [-3, 0.57], [0, 0.72], [1, 0.8], [3, 1]]; if (db <= -20) return 0; for (let i = 1; i < P.length; i++) if (db <= P[i][0]) return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * (db - P[i - 1][0]) / (P[i][0] - P[i - 1][0]); return 1.04; };
          const tgt = lv ? [toU(lv[0]), toU(lv[1])] : [0, 0], k = Math.min(1, dt / 0.3); tape2S.vu = tape2S.vu.map((v, i) => v + (tgt[i] - v) * k); }   /* VU: CD 2와 같은 방식 */
        try { tape2.draw({ ...moodSt(), mono: MONO(), toon, jacket: jkFloor(), door: tapeDoor.d * tapeDoor.d * (3 - 2 * tapeDoor.d), lift: tapeDoor.l, q, spinL: S.tl * TAU, spinR: S.tr * TAU, press: cdPress && Date.now() < cdPress.until ? cdPress.i : -1, knob: -0.5 * Math.PI - v01 * 5 / 3 * Math.PI, vu: tape2S.vu, power: !tape2S.off, latch: pl ? 2 : (where() && !cdStop ? 4 : -1), sel: tape2S.sel, nr: tape2S.nr, inp: tape2S.inp, finish: MONOF() ? 'grey' : tapeFin === 'clear' ? 'walnut' : tapeFin /* 투명은 TAPE 1만 */, distK: (S.distK || 1) * roomK((jkFloor() ? 1.32 : 1) /* 케이스 바닥: 케이스까지 들어오게 뒤로 */ * CDK * 1.3 / 1.1 / 1.08 /* 8% 크게 (형 2026-12-02) */), shiftY: (S.shiftY || 0) + (jkFloor() ? 0.06 : 0), pan: S.pan, az: S.az, el: S.el, shift: (L - Rr) / W, aspEff: Math.max(0.5, (W - L - Rr) / H) }); } catch (e) { const em = String(e && e.stack || e); if (!frame || em !== window.__drawErr) { window.__drawErr = em; console.error(e); try { apT('draw err ' + em.slice(0, 300)); } catch (x) {} } }
      } else if (T3ON()) { try { tape3.draw({ mono: MONO(), toon, door: tapeDoor.d * tapeDoor.d * (3 - 2 * tapeDoor.d), lift: tapeDoor.l, q, spinL: S.tl * TAU, spinR: S.tr * TAU, press: cdPress && Date.now() < cdPress.until ? cdPress.i : -1, latch: pl ? 2 : -1, finish: MONOF() ? 'black' : tape3Fin, distK: (S.distK || 1) * CDK * 1.3 / 1.1 * 0.34 /* 휴대용 13.5cm — 가까이 (형 2026-12-07) */, shiftY: S.shiftY || 0, pan: S.pan, az: S.az, el: S.el, shift: (L - Rr) / W, aspEff: Math.max(0.5, (W - L - Rr) / H) }); } catch (e) { const em = String(e && e.stack || e); if (!frame || em !== window.__drawErr) { window.__drawErr = em; console.error(e); try { apT('draw err ' + em.slice(0, 300)); } catch (x) {} } } } else
      try { tape.draw({ ...moodSt(), jacket: jkFloor(), mono: MONO(), toon, door: tapeDoor.d * tapeDoor.d * (3 - 2 * tapeDoor.d), lift: tapeDoor.l, vol: v01, finish: MONOF() ? 'grey' : tapeFin, press: cdPress && Date.now() < cdPress.until ? cdPress.i : -1, knob: -0.5 * Math.PI - v01 * 5 / 3 * Math.PI /* 0 = 6시 → 100% = 4시 (형 2026-12-01: 평소 10시쯤, 4시 넘으면 불안해서 막음) */, q, spinL: S.tl * TAU, spinR: S.tr * TAU, playing: pl, lit: 1, distK: (S.distK || 1) * roomK((PHONE ? 0.8 : innerWidth <= 760 ? 0.7 : 0.6) / 0.693 * 1.1) /* 카세트 화면 크기 70% → 10% 키움 → 10% 줄임 (형 2026-11-29) → 다시 10% 줄임 (형 2026-12-02) */, shiftY: (S.shiftY || 0) + (jkFloor() ? 0.06 : 0), pan: S.pan, az: S.az, el: S.el, shift: (L - Rr) / W, aspEff: Math.max(0.5, (W - L - Rr) / H) }); } catch (e) { const em = String(e && e.stack || e); if (!frame || em !== window.__drawErr) { window.__drawErr = em; console.error(e); try { apT('draw err ' + em.slice(0, 300)); } catch (x) {} } }
      if (moodDeck()) ampBloom(); if (frame++ % 15 === 0) hud(); return; }
    const cq = (() => { const len = Number(now && now.length) || 0; return n && w ? Math.min(1, (w.idx + (len ? w.pos / len : 0)) / n) : 0; })();
    if (CD2ON()) { const t = performance.now() - cdLoad.t0, io = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }; if (pl && cd2S.open) cd2S.open = false; if (pl && cd2S.off) cd2S.off = false; /* 목록에서 틀면 뚜껑 닫히고 전원 켜짐 */
      cd2S.l += ((cd2S.open ? 1 : 0) - cd2S.l) * Math.min(1, dt * 6); const intro = t >= 0 && t < 2800, lid = intro ? (t < 300 ? 0 : t < 900 ? io((t - 300) / 600) : t < 2000 ? 1 : 1 - io((t - 2000) / 700)) : cd2S.l, dUp = intro ? (t < 1000 ? 0.16 : 0.16 * (1 - io((t - 1000) / 800))) : 0; /* 고르면: 뚜껑 열림 → 판 내려앉음 → 뚜껑 닫힘 */
      { const lv = !cd2S.off ? vuLv() : null, toU = (r) => { const db = 20 * Math.log10(Math.max(1e-5, r)) + 22, P = [[-20, 0], [-10, 0.22], [-7, 0.34], [-5, 0.45], [-3, 0.57], [0, 0.72], [1, 0.8], [3, 1]]; if (db <= -20) return 0; for (let i = 1; i < P.length; i++) if (db <= P[i][0]) return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * (db - P[i - 1][0]) / (P[i][0] - P[i - 1][0]); return 1.04; };   /* 레벨 미터 (형 2026-12-01): 데모 음원은 실제 나오는 소리 크기로 · 0VU = -22dBFS (클래식 데모 음원이 조용해서) · 진짜 미터처럼 0.3초 정도로 오르내림. Roon 재생은 잴 수 없어 쉼 */
        const tgt = lv ? [toU(lv[0]), toU(lv[1])] : [0, 0]; cd2S.vu = cd2S.vu || [0, 0]; const k = Math.min(1, dt / 0.3); cd2S.vu = cd2S.vu.map((v, i) => v + (tgt[i] - v) * k); }
      try { CDX().draw({ ...moodSt(), mono: MONO(), toon, jacket: jkFloor(), cdCase, vu: cd2S.vu, sled: cq, finish: MONOF() ? 'black' : cdFinish, /* CD 1과 같은 실버·검정·흰색 (형 2026-12-01) */ lid, discUp: dUp, press: cdPress && Date.now() < cdPress.until ? cdPress.i : -1, spin: S.cdTh, smear: S.cdSmear || 0, knob: -0.5 * Math.PI - v01 * 5 / 3 * Math.PI, power: !cd2S.off, lit: cd2S.off ? 0 : 1, distK: (S.distK || 1) * roomK((jkFloor() ? 1.32 : 1) /* 케이스 바닥: 케이스까지 들어오게 뒤로 */ * CDK * 1.3 / 1.1 /* 10% 크게 (형 2026-12-01) */) * (cdModel === 3 ? (jkFloor() ? 0.57 /* 무드: CD를 크게 (형 12/12 '주인공인데 너무 작아', 전 0.68) */ : 0.42) : 1) /* CD 3 휴대용은 14cm — 가까이 (형 2026-12-07) */ * (CD2P() && !view && cdModel === 2 ? 1.65 : 1) /* 세로 CD2: 조금 뒤로 (distK 클수록 작게) — FREE에서만 (형 2026-12-07: 고정 각도까지 밀려 엉망) */, shiftY: (S.shiftY || 0) + (jkFloor() ? (cdModel === 3 ? -0.06 : 0.05) : 0), pan: S.pan, az: S.az, el: S.el, shift: (L - Rr) / W + (CD2P() && !view && cdModel === 2 ? -0.5 : 0) /* 세로 CD2: 왼쪽으로 옮기고 조금 뒤로 — 볼륨 손잡이까지 보이게 (형 2026-12-05) */, aspEff: Math.max(0.5, (W - L - Rr) / H) }); } catch (e) { if (!frame || !window.__cdErr) { window.__cdErr = String(e && e.stack || e); console.error(e); } }
      if (moodDeck()) ampBloom(); if (frame++ % 15 === 0) hud(); return; }
    if (pl && cd1Off && !CD2ON()) cd1Off = false;   /* 목록에서 틀면 전원 켜짐 */
    try { cd.draw({ ...moodSt(), mono: MONO(), toon, stab: cdStab, jacket: jkFloor(), cdCase, ...cdDrop(), sled: cq, press: cdPress && Date.now() < cdPress.until ? cdPress.i : -1, finish: MONOF() ? 'black' : cdFinish, skin: SKINS[skin], spin: S.cdTh, smear: S.cdSmear || 0, knob: -0.5 * Math.PI - v01 * 5 / 3 * Math.PI /* 0 = 6시 → 100% = 4시 (형 2026-12-01: 평소 10시쯤, 4시 넘으면 불안해서 막음) */, lit: cd1Off ? 0 : 1, power: !cd1Off, distK: (S.distK || 1) * roomK((jkFloor() ? 1.32 : 1) /* 케이스 바닥: 케이스까지 들어오게 뒤로 */ * CDK), /* CD 크기를 LP에 맞춤 (형 2026-11-29) */ shiftY: (S.shiftY || 0) + (jkFloor() ? 0.05 : 0), pan: S.pan, az: S.az, el: S.el, shift: (L - Rr) / W, aspEff: Math.max(0.5, (W - L - Rr) / H) }); } catch (e) { const em = String(e && e.stack || e); if (!frame || em !== window.__drawErr) { window.__drawErr = em; console.error(e); try { apT('draw err ' + em.slice(0, 300)); } catch (x) {} } }
    if (moodDeck()) ampBloom(); if (frame++ % 15 === 0) hud(); return; }
  try { renderer.draw({ amp: ampSt(), dark: ampDark * (model === 'compact' ? 0.86 : 1), lamp: lampK() / (model === 'compact' ? 0.86 : 1), lampC: lampCol(), toon, cart: lpCart, lpStab, vc: isPh(lpVc) ? 'photo' : lpVc /* 사진 여러 장 — 그리기는 모두 '사진 판' */, jacket: jkFloor(), lid: lidTick(), discUp: Math.max(lpUp(), (window.__fs = flipSt()).up), flip: window.__fs.ang, press: lpPress && Date.now() < lpPress.until ? lpPress.i : -1, model, vwood, vplate, skin: model === 'dj' ? DJ_SKINS[djFin] : model === 'compact' ? CP_SKINS[cpFin] : SKINS[skin], mono: MONO(), faderY: S.faderY || 0, dialV: dialV(), ledPitch: (where() && now.state === 'playing') ? 1 : 0.15, led33: needleOn(), led45: Date.now() < stopUntil || (parked && stopUntil > 0 && Math.abs(S.al - restA()) > 0.003), distK: (S.distK || 1) * (jkFloor() ? 1.22 : 1) /* 바닥 재킷: 재킷까지 들어오게 뒤로 */ * (model === 'vintage' ? 1.08 : !MINI && innerWidth < innerHeight && innerWidth <= 760 ? 1.16 /* 세로 LP1: 볼륨까지 들어오게 조금 뒤로 (형 2026-12-05) */ : 1), shiftY: (S.shiftY || 0) + (model === 'vintage' ? 0.03 : 0) + (jkFloor() ? 0.06 : 0) /* 아래 곡 정보 자리 비움 */, pan: S.pan, thp: S.thp, al: S.al, zt: S.zt, zoom: S.zoom, az: S.az, el: S.el, motor: power, rpm: 33.3333, shift: (L - Rr) / W + (model === 'modern' && !MINI && innerWidth < innerHeight && innerWidth <= 760 ? -0.28 : 0) /* 세로 LP1: 기기를 왼쪽으로 옮겨 볼륨까지 다 보이게 (형 2026-12-05) */, aspEff: Math.max(0.5, (W - L - Rr) / H) }); } catch (e) { const em = String(e && e.stack || e); if (!frame || em !== window.__drawErr) { window.__drawErr = em; console.error(e); try { apT('draw err ' + em.slice(0, 300)); } catch (x) {} } }
  ampBloom();
  if (snapReq) { const f = snapReq; snapReq = null; try { f(canvas); } catch (e) {} }
  if (frame++ % 15 === 0) hud();
}
/* 잠금화면·제어센터 (형 2026-12-07 '애플뮤직 것인 줄 알았다'): 이 기기에서 소리 날 때(Apple Music·데모)만 — 곡 / 연주자 / Analog Play · 기기, 그림 = 지금 우리 기기 화면, 버튼 = 이전·다음 곡.
   Roon은 소리가 집에서 나서 아이폰 잠금화면에 안 나옴 (앱이 돼야 함). 없애려면 이 덩어리와 tick의 snapReq 줄을 지움 */
{ const MS = navigator.mediaSession, NAT = () => window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.apNow;   /* NAT: 아이폰 앱 안이면 위젯으로도 보냄 (형 2026-12-07) */
  const LK = (AM || DEMO) && MS && window.MediaMetadata;   /* 잠금화면: 이 아이폰이 소리 낼 때만(AM·데모). 앱 위젯: Roon으로 틀 때도 (형 2026-12-07 '곡 틀었는데 로고 그대로') */
  if ((LK || NAT()) && !MINI) {
    const DN = { lp: 'LP', cd: 'CD', tape: 'Cassette' }; let key = '', art = '', artKey = '', artAt = 0;
    const H = { play: () => cdButton(1), pause: () => cdButton(1), previoustrack: () => cdButton(0), nexttrack: () => cdButton(3), seekbackward: null, seekforward: null };
    const hook = () => { if (MS) for (const k in H) try { MS.setActionHandler(k, H[k]); } catch (e) {} };
    let natKey = '';
    const shot = () => new Promise((res) => { snapReq = (c) => { const W = c.width, Hh = c.height, z = Math.min(W, Hh), o = document.createElement('canvas'); o.width = o.height = 512;
      o.getContext('2d').drawImage(c, (W - z) / 2, (Hh - z) / 2, z, z, 0, 0, 512, 512); res(o.toDataURL('image/jpeg', 0.85)); }; setTimeout(() => res(''), 1500); }); window.__apSnap = shot;   /* 점검용 */
    setInterval(async () => { try {
      if (!['lp', 'cd', 'tape'].includes(deck) || !now || !now.ok || !now.line1 || !(now.state === 'playing' || now.state === 'paused')) return;
      const al = 'Analog Play · ' + DN[deck], k = now.line1 + '|' + (now.line2 || '') + '|' + al;
      const ak = k + '|' + skin + '|' + monoK + '|' + (window.__apCv || 0); if (ak !== artKey && Date.now() - artAt > 3000 && Date.now() - (window.__apCvAt || 0) > 1500 && !document.hidden) { artAt = Date.now(); const u = await shot(); if (u) { art = u; artKey = ak; key = ''; } }
      { const n = NAT(), nk = k + '|' + now.state + '|' + art.length; if (n && nk !== natKey) { natKey = nk; try { n.postMessage({ title: now.line1, artist: now.line2 || '', album: al, playing: now.state === 'playing', art, src: AM ? 'am' : DEMO ? 'demo' : 'roon', ctl: String(RL || ''), zone: String(now.selected || now.zone || '') });   /* src·ctl·zone: 앱 잠금화면 카드용 (형 2026-12-09) */ } catch (e) {} } }
      if (!LK) return;
      const m = MS.metadata; if (k === key && m && m.album === al && (!art || (m.artwork && m.artwork.length))) return;   /* Apple Music이 제 것으로 덮으면 다시 씀 */
      MS.metadata = new MediaMetadata({ title: now.line1, artist: now.line2 || '', album: al, artwork: art ? [{ src: art, sizes: '512x512', type: 'image/jpeg' }] : (album && album.cover ? [{ src: album.cover, sizes: '512x512' }] : []) }); key = k; hook();
    } catch (e) {} }, 1000); } }

(async () => {
  if (DEMO && !MINI && !ATLAS && ALDECK()) { const go = await Promise.race([followDemo(), new Promise((r) => setTimeout(() => r(false), 2500))]); if (go) return; } /* 그리기 전에: Roon 앨범으로 넘어갈지 (형 2026-12-05 껌뻑임) */
  document.documentElement.classList.remove('ap-wait');
  poll();
  const a = await loadAlbum(Q.get('id') || (DEMO ? 'demo' : ''), Q.get('t') || ''); /* 데모는 id 없이 열어도 무료 음원 목록 (형 2026-12-01: 주소에 id=demo가 빠지면 곡목이 비던 것) */
  if (!a.cover && Q.get('cover')) a.cover = Q.get('cover');
  await useAlbum(a);
  for (let i = 0; i < 30 && !now; i++) await new Promise((r) => setTimeout(r, 100)); // 첫 재생 정보 기다림
  if (MINI) { view = VIEWS[Q.get('mv')] ? Q.get('mv') : 'miniSide'; S.az = VIEWS[view].az; S.el = VIEWS[view].el; camT = null; }
  if (followNow()) return; if (!MINI && !NOWM && now && now.ok && now.state === 'playing' && !mine()) { if (!PHONE) stopAll(false, true); // 아이폰: 나오던 음악은 바늘을 놓을 때까지 그대로
    parked = true; S.al = restA(); S.zt = 5e-3; S.spd = 0; power = false; } // 다른 음반이 나오던 중이면 멈추고 바늘은 거치대
  if (MINI) { parked = !mine(); power = true; S.spd = 1; }
  else if (mine() && now.state === 'playing') power = true;
  else { parked = true; power = false; S.al = restA(); S.zt = 5e-3; S.spd = 0; } // 형 2026-11-28: 열 때는 초기화 — 멈춰 있던 자리로 바늘이 저절로 가지 않고 거치대에서 시작
  setDeck(deck); if (deck === 'tv' && !view) { S.az = TV_FREE.az; S.el = TV_FREE.el; } /* TV FREE 시작: 윗면 살짝 */
  tick();
})();
window.__listen = { S, VIEWS, renderer, get tape() { return tape; }, get AC() { return AC; }, get noiseG() { return noiseG; }, get now() { return now; }, get rec() { return rec; }, where, playAt };

if (document.hidden && PHONE) { const vis = () => { if (!document.hidden) { removeEventListener('visibilitychange', vis); location.reload(); } }; addEventListener('visibilitychange', vis); } /* 형 2026-12-07 앱: 아이폰이 뒤에서 화면을 새로 불러오면 크기를 잘못 읽어 각도가 틀어짐 → 보이는 순간 한 번 더 불러옴 */
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); clearTimeout(window.__glT); window.__glT = setTimeout(() => { let t = 0; try { t = +sessionStorage.getItem('apGLr') || 0; } catch (x) {} if (Date.now() - t < 30000) return; try { sessionStorage.setItem('apGLr', String(Date.now())); } catch (x) {} if (document.hidden) { addEventListener('visibilitychange', () => { if (!document.hidden) location.reload(); }); return; } location.reload(); }, 2500); }); /* 형 2026-12-07 앱: 뒤에 있을 때 다시 불러오면 화면 크기를 잘못 읽어 옆에서 본 각도로 열림 → 다시 보일 때 불러옴 */ canvas.addEventListener('webglcontextrestored', () => clearTimeout(window.__glT)); /* 아이폰이 3D를 잃고 안 돌려주면 검은 화면으로 남던 것 (형 2026-12-07 공개용, Roon 재생 중 Apple Music 고름) → 2.5초 뒤 한 번 새로 엶. 30초 안엔 다시 안 함 */ canvas.addEventListener('webglcontextrestored', () => location.reload()); /* 아이폰이 메모리 모자라 3D를 잃으면 빈 화면으로 남던 것 → 되살아나면 새로 그림 (코덱스 검사, 2026-12-02) */
let _safeL = 0, _safeAt = 0; function safeL() { const t = performance.now(); if (t - _safeAt > 500) { _safeAt = t; _safeL = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sal')) || 0; } return _safeL; } /* 화면 왼쪽 안전 여백 (0.5초마다만 읽음) */
const wakeTunerAudio = () => { try { if (tuner && tuner.ac && tuner.ac.state !== 'running' && tuner.ac.state !== 'closed') tuner.ac.resume(); } catch (e) {} };
['pointerup', 'touchend', 'click', 'keydown'].forEach((ev) => addEventListener(ev, wakeTunerAudio, { capture: true, passive: true }));
document.addEventListener('visibilitychange', () => { if (!document.hidden) wakeTunerAudio(); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) [1800, 4500].forEach((t) => setTimeout(followNow, t)); }); addEventListener('pageshow', (e) => { if (e.persisted) [1800, 4500].forEach((t) => setTimeout(followNow, t)); }); /* 다른 앱 다녀오면 지금 나오는 음반으로 */ /* 아이폰 사파리: 손가락이 닿는 순간(pointerdown)엔 소리 허락이 없어 라디오 소리 장치가 '멈춤'으로 남아 무음 → 손을 뗄 때 깨움, 다른 앱 다녀와도 깨움 (2026-12-02 시뮬레이터로 확인) */
window.__dbgTuner = () => tuner && ({ on: tuner.on, ac: tuner.ac && tuner.ac.state, paused: tuner.au && tuner.au.paused, ready: tuner.ready, t: tuner.au && +tuner.au.currentTime.toFixed(1), direct: tuner.direct, failed: tuner.failed, vol: +tuner.vol.toFixed(2), f: tuner.f }); /* 점검용 (임시) */
/* SET 뒤 하나씩 바꾸기 (형 2026-12-07): 판 색·라벨·디스크 인쇄·카세트 껍데기·라벨을 손으로 바꾸면 그 부분만 통일에서 뺌 — 시작할 때 부르는 건 위에서 이미 끝남 */
{ const wrap = (f, k) => function (...a) { ovAdd(k); return f.apply(this, a); }; setLpVc = wrap(setLpVc, 'disc'); setLpLabel = wrap(setLpLabel, 'label'); setCdPr = wrap(setCdPr, 'cdpr'); setTpShell = wrap(setTpShell, 'face'); setTpLabel = wrap(setTpLabel, 'face'); }
