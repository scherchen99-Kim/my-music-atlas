/* 형 12/14 '앨범 → 재생으로 넘어가는 장면' (Codrops Record Player 참고): 앨범을 고르면 그 표지 자리에서 판(LP)·CD·테이프가 빠져나와 기기 쪽으로 감.
   고르는 순간 표지 자리·그림을 적어 두고, 새로 열린 화면에서 그 자리부터 이어서 보여 줌 (고르면 화면을 새로 여는 구조라서).
   빼려면 index.html 의 pickfx.js 한 줄을 지우면 됨. */
(function () {
  var KEY = 'apPickFx';
  /* 1. 고르는 순간: 앨범 칸(Apple·Roon·데모·탐험·내 앨범)에서 그림이 있는 칸을 누르면 그 그림 자리를 적어 둠 */
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t || !t.closest || !t.closest('#al-lib, #al-sheet')) return;
    var n = t, img = null;
    for (var i = 0; i < 5 && n && !img; i++) { img = n.tagName === 'IMG' ? n : n.querySelector && n.querySelector('img'); n = n.parentElement; }
    if (!img || !img.src) return; var r = img.getBoundingClientRect(); if (r.width < 24) return;
    try { sessionStorage.setItem(KEY, JSON.stringify({ src: img.currentSrc || img.src, x: r.left, y: r.top, w: r.width, h: r.height, t: Date.now() })); } catch (x) {}
  }, true);

  /* 2. 새 화면: 방금 고른 거면 장면을 보여 줌 */
  var d = null; try { d = JSON.parse(sessionStorage.getItem(KEY) || 'null'); sessionStorage.removeItem(KEY); } catch (x) {}
  if (!d || Date.now() - d.t > 10000) return;
  var pk = 0; try { pk = +sessionStorage.getItem('apPick') || 0; } catch (x) {}
  if (Math.abs(pk - d.t) > 3000) return;   /* 실제로 고른 게 아니면(하트 등) 안 함 */
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var deck = (new URLSearchParams(location.search).get('deck') || 'lp');
  if (deck !== 'lp' && deck !== 'cd' && deck !== 'tape') return;

  function go() {
    var W = innerWidth, H = innerHeight, s = Math.min(d.w, d.h), x = d.x + (d.w - s) / 2, y = d.y + (d.h - s) / 2;
    var box = document.createElement('div');
    box.style.cssText = 'position:fixed;inset:0;z-index:99990;pointer-events:none;overflow:hidden';
    var disc = document.createElement('div'), cov = document.createElement('div');
    var pos = 'position:absolute;left:' + x + 'px;top:' + y + 'px;width:' + s + 'px;height:' + s + 'px;';
    var url = 'url("' + String(d.src).replace(/"/g, '%22') + '")';
    cov.style.cssText = pos + 'background:#111 ' + url + ' center/cover no-repeat;box-shadow:0 6px 22px rgba(0,0,0,.45)';
    if (deck === 'lp') {
      disc.style.cssText = pos + 'border-radius:50%;background:radial-gradient(circle,#0a0a0a 0 3%,transparent 3.2%),' + url + ' center/34% 34% no-repeat,repeating-radial-gradient(circle,#141414 0 1.2px,#1d1d1d 1.6px 2.6px);box-shadow:0 4px 18px rgba(0,0,0,.5)';
      /* 라벨: 가운데 34% 원 */
      var lab = document.createElement('div'); lab.style.cssText = 'position:absolute;left:33%;top:33%;width:34%;height:34%;border-radius:50%;background:' + url + ' center/cover;box-shadow:inset 0 0 0 1px rgba(0,0,0,.4)';
      var hole = document.createElement('div'); hole.style.cssText = 'position:absolute;left:48.5%;top:48.5%;width:3%;height:3%;border-radius:50%;background:#0a0a0a';
      disc.appendChild(lab); disc.appendChild(hole); disc.style.background = 'repeating-radial-gradient(circle,#141414 0 1.2px,#1d1d1d 1.6px 2.6px)';
    } else if (deck === 'cd') {
      disc.style.cssText = pos + 'border-radius:50%;background:radial-gradient(circle,transparent 0 7.5%,#cfd2d6 7.7% 15%,rgba(255,255,255,.0) 15.2%),conic-gradient(from 30deg,#d9dce0,#f4f5f7,#b9bdc3,#e8eaee,#c4c8ce,#f2f3f5,#d9dce0);box-shadow:0 4px 18px rgba(0,0,0,.45)';
    } else {
      var th = s * 0.64; disc.style.cssText = 'position:absolute;left:' + x + 'px;top:' + (y + (s - th) / 2) + 'px;width:' + s + 'px;height:' + th + 'px;border-radius:' + (s * 0.04) + 'px;background:#1a1a1b;box-shadow:0 4px 18px rgba(0,0,0,.5)';
      var lb2 = document.createElement('div'); lb2.style.cssText = 'position:absolute;left:7%;top:9%;width:86%;height:56%;border-radius:2px;background:' + url + ' center/cover';
      disc.appendChild(lb2);
    }
    box.appendChild(disc); box.appendChild(cov); document.body.appendChild(box);
    if (!disc.animate) { box.remove(); return; }
    /* 3D를 불러오는 동안은 화면이 버벅여 장면이 끊김 → 표지만 그 자리에 두고, 화면이 매끄러워지면(연속 4프레임 40ms 안쪽) 시작. 최대 3초 */
    var t0 = performance.now(), last = t0, ok = 0;
    (function wait(now) { now = now || performance.now(); ok = now - last < 40 ? ok + 1 : 0; last = now; if (ok >= 4 || now - t0 > 3000) run(); else requestAnimationFrame(wait); })();
    function run() {
    var ease = 'cubic-bezier(.22,.7,.2,1)', spin = deck === 'tape' ? 0 : 140;
    /* 1단: 판이 표지 옆으로 빠져나옴 */
    var out = s * 0.58;
    disc.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(' + out + 'px) rotate(' + spin * 0.4 + 'deg)' }], { duration: 480, easing: ease, fill: 'forwards' }).onfinish = function () {
      /* 2단: 표지는 사라지고, 판은 기기 자리(화면 가운데 조금 위)로 가며 작아지고 사라짐 */
      var cx = W / 2 - (x + s / 2 + out), cy = H * 0.42 - (y + s / 2), k = Math.max(0.35, Math.min(1.4, Math.min(W, H) * 0.32 / s));
      cov.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(.94)' }], { duration: 380, easing: 'ease-out', fill: 'forwards' });
      disc.animate([{ transform: 'translate(' + out + 'px,0) rotate(' + spin * 0.4 + 'deg) scale(1)', opacity: 1 }, { transform: 'translate(' + (out + cx) + 'px,' + cy + 'px) rotate(' + spin + 'deg) scale(' + k + ')', opacity: 1, offset: 0.75 }, { transform: 'translate(' + (out + cx) + 'px,' + cy + 'px) rotate(' + spin * 1.1 + 'deg) scale(' + k * 0.96 + ')', opacity: 0 }], { duration: 760, easing: ease, fill: 'forwards' }).onfinish = function () { box.remove(); };
    };
    }
  }
  if (document.body) go(); else document.addEventListener('DOMContentLoaded', go);
})();
