/* Analog Play Connect 찾기 (형 2026-12-05) — 공개 주소에서 Roon을 쓰려면 Roon 컴퓨터에 설치한 Connect를 찾아야 함.
   집 컴퓨터(Album Library 서버, 8800)에서 열면 그 서버의 /rl 을 그대로 씀.
   데스크탑: 이 컴퓨터의 Connect(127.0.0.1:8796) → 없으면 Analog Play 중계소(같은 집 인터넷의 Connect). 휴대폰: 중계소만.
   찾은 주소는 apConn에 적어 둠 → 감상실이 다시 열릴 때 바로 씀. 127.0.0.1 찾기는 사용자가 Roon을 고를 때만(브라우저 허용 창 때문) */
const O = location.origin, HOME = location.port === '8800';
const MOB = /iPhone|iPad|iPod|Android/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const LOCAL = 'http://127.0.0.1:8796', RELAY = 'https://analog-play-relay.classicalatlas.workers.dev/api';
const f0 = window.fetch.bind(window);
const hello = (b, ms) => { const c = new AbortController(); setTimeout(() => c.abort(), ms); return f0(b + '/hello', { cache: 'no-store', signal: c.signal }).then((r) => r.json()).then((j) => (j && j.app === 'analogplay-connect' ? j : null)).catch(() => null); };
window.apHome = HOME;
window.apConnBase = () => { if (HOME) return O + '/rl'; try { return localStorage.getItem('apConn') || ''; } catch (e) { return ''; } };
window.apConnHello = hello;
window.apConnFind = async () => { if (HOME) return O + '/rl';
  let b = '', j = null;
  if (!MOB) { j = await hello(LOCAL, 1500); if (j) b = LOCAL; }
  if (!b) { j = await hello(RELAY, 5000); if (j) b = RELAY; }
  try { b ? localStorage.setItem('apConn', b) : localStorage.removeItem('apConn'); } catch (e) {}
  return b; };
