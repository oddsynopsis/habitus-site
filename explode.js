/* Habitus pitch site: exploded view (effect 4).
   Loaded lazily by app.js when the section is near the viewport.
   Real CSS 3D (perspective, preserve-3d). Scroll is never hijacked: the stage is
   position: sticky and the page scrolls normally. Without this file, or with
   reduced motion, the page shows the static layered diagram and the loop. */
(function () {
  'use strict';
  var xv = document.getElementById('xv');
  if (!xv || xv.classList.contains('is-3d')) return;
  var scene = document.getElementById('xv-scene');
  var stage = xv.querySelector('.xv-stage');
  var track = xv.querySelector('.xv-track');
  var items = [].slice.call(xv.querySelectorAll('.xv-layers li'));
  if (!scene || !stage || !track || !items.length) return;

  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var seg = function (p, a, b) { return clamp((p - a) / (b - a), 0, 1); };
  var ease = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

  var slabs = items.map(function (li, i) {
    var s = document.createElement('div');
    s.className = 'slab';
    s.style.setProperty('--i', i);
    var n = document.createElement('i');
    n.textContent = String(i + 1);
    s.appendChild(n);
    scene.appendChild(s);
    return s;
  });
  xv.classList.add('is-3d');

  var N = items.length, target = 0, cur = -1, running = false, lastShown = -2, lastActive = -2;
  var f = function (n, d) { return n.toFixed(d); };
  var layersEl = xv.querySelector('.xv-layers'), loopEl = xv.querySelector('.xv-loop'), hintEl = xv.querySelector('.xv-hint');
  var mobile = function () { return window.innerWidth <= 820; };

  function targetP() {
    var r = track.getBoundingClientRect();
    var range = r.height - window.innerHeight;
    return range > 0 ? clamp(-r.top / range, 0, 1) : 0;
  }

  // Draw one frame for progress p. Only transform and opacity are written, directly,
  // so the browser can animate the layers on the GPU without restyling the page.
  function draw(p) {
    // phases: explode 0 to .5, hold to .62, reassemble to .82, flatten into the loop to .95
    var e = p < 0.5 ? ease(seg(p, 0, 0.5)) : p < 0.62 ? 1 : 1 - ease(seg(p, 0.62, 0.82));
    var shift = ease(seg(p, 0, 0.2)) * (1 - ease(seg(p, 0.62, 0.82)));
    var flat = ease(seg(p, 0.78, 0.93));
    var rx = 62 * (1 - flat), rz = -38 * (1 - flat);
    var so = 1 - seg(p, 0.86, 0.95);
    var lo = 1 - seg(p, 0.58, 0.7);
    var lo2 = seg(p, 0.88, 0.98);
    var sc = mobile() ? 0.6 : 1;
    var sx = mobile() ? 0 : shift * -15 * window.innerWidth / 100;

    scene.style.transform = 'translate3d(' + f(sx, 1) + 'px,0,0) scale(' + sc + ') rotateX(' + f(rx, 2) + 'deg) rotateZ(' + f(rz, 2) + 'deg)';
    for (var i = 0; i < N; i++) {
      slabs[i].style.transform = 'translateZ(' + f((6 + e * 66) * i, 1) + 'px)';
      slabs[i].style.opacity = f(so, 3);
    }
    if (layersEl) layersEl.style.opacity = f(lo, 3);
    if (loopEl) loopEl.style.opacity = f(lo2, 3);
    if (hintEl) hintEl.style.opacity = f(1 - seg(p, 0, 0.06), 3);

    var shown = p < 0.04 ? -1 : Math.min(N - 1, Math.floor((p - 0.04) / 0.075));
    var active = p < 0.62 ? shown : -1;
    if (shown !== lastShown) {
      lastShown = shown;
      items.forEach(function (li, i) { li.classList.toggle('on', i <= shown); li.classList.toggle('latest', i === shown); });
    }
    if (active !== lastActive) {
      lastActive = active;
      slabs.forEach(function (s, i) { s.classList.toggle('on', i === active); });
    }
  }

  // Ease the drawn progress toward the scroll position so wheel steps feel continuous.
  function tick() {
    var d = target - cur;
    cur = Math.abs(d) < 0.0004 ? target : cur + d * 0.085;
    draw(cur);
    if (cur !== target) requestAnimationFrame(tick); else running = false;
  }
  function request() {
    target = targetP();
    if (!running) { running = true; requestAnimationFrame(tick); }
  }
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', function () { cur = -1; request(); });
  target = targetP(); cur = target; draw(cur);
})();
