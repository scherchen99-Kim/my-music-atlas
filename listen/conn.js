/* Analog Play Connect 찾기 (형 2026-12-05) — 공개 주소에서 Roon을 쓰려면 Roon 컴퓨터에 설치한 Connect를 찾아야 함.
   집 컴퓨터(Album Library 서버, 8800)에서 열면 그 서버의 /rl 을 그대로 씀.
   데스크탑: 이 컴퓨터의 Connect(127.0.0.1:8796) → 없으면 Analog Play 중계소(같은 집 인터넷의 Connect). 휴대폰: 중계소만.
   찾은 주소는 apConn에 적어 둠 → 감상실이 다시 열릴 때 바로 씀. 127.0.0.1 찾기는 사용자가 Roon을 고를 때만(브라우저 허용 창 때문) */
const O = location.origin, HOME = location.port === '8800';
const MOB = /iPhone|iPad|iPod|Android/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
/* 자동 점검용 (형 2026-12-05): localhost에서 apTestConn이 있으면 진짜 Connect·중계소 대신 가짜 Connect만 씀 — 형 Roon을 절대 안 건드림. 공개 주소에선 작동 안 함 */
const TEST = (() => { try { return /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? localStorage.getItem('apTestConn') || '' : ''; } catch (e) { return ''; } })();
const LOCAL = TEST || 'http://127.0.0.1:8796', RELAY = TEST || 'https://analog-play-relay.classicalatlas.workers.dev/api';
const f0 = window.fetch.bind(window);
const hello = (b, ms) => { const c = new AbortController(); setTimeout(() => c.abort(), ms); return f0(b + '/hello', { cache: 'no-store', signal: c.signal }).then((r) => r.json()).then((j) => (j && j.app === 'analogplay-connect' ? j : null)).catch(() => null); };
window.apHome = HOME;
window.apConnBase = () => { if (HOME) return O + '/rl'; try { return localStorage.getItem('apConn') || ''; } catch (e) { return ''; } };
window.apConnHello = hello; window.apConnFar = (b) => !HOME && !MOB && !TEST && b === RELAY;   /* 데스크탑인데 중계소를 쓰는 중 */
window.apConnFind = async () => { if (HOME) return O + '/rl';
  let b = '', j = null;
  if (!MOB) { j = await hello(LOCAL, 1500); if (j) b = LOCAL; }
  window.apConnMany = false; if (!b) { const c = new AbortController(), k = setTimeout(() => c.abort(), 5000); j = await f0(RELAY + '/hello', { cache: 'no-store', signal: c.signal }).then((r) => r.json()).catch(() => null); clearTimeout(k); if (j && j.app === 'analogplay-connect') b = RELAY; else if (j && j.error === 'many') window.apConnMany = true; } /* many = 한 집에 Connect 여러 대인데 같은 Roon인지 증명이 안 됨 (형 12/21) */
  try { b ? localStorage.setItem('apConn', b) : localStorage.removeItem('apConn'); } catch (e) {}
  return b; };
