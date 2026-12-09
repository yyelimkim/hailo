// Page grid + side rulers: fixed layers behind the content. They show once the
// hero is scrolled past (the `nav-on` class), and the grid brightens around the cursor.
(function () {
  ['page-grid', 'page-grid page-grid--hot', 'page-ruler page-ruler--l', 'page-ruler page-ruler--r'].forEach(function (c) {
    var d = document.createElement('div');
    d.className = c;
    d.setAttribute('aria-hidden', 'true');
    document.body.prepend(d);
  });
})();

// Grid reveal: the same comet trail as the hero (js/intro.js) — a lagging chain of
// soft spots that follows the cursor and fades when it rests or leaves.
(function () {
  var hot = document.querySelector('.page-grid--hot');
  if (!hot) return;
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var N = 9, HEAD = 0.045, CHAIN = 0.22, R = 210;     // same values as the hero
  var pts = [];
  for (var i = 0; i < N; i++) pts.push({ x: 0, y: 0 });
  var tx = 0, ty = 0, grow = 0, target = 0, inside = false, lastMove = 0, running = false;
  var NONE = 'linear-gradient(transparent, transparent)';

  function frame(now) {
    if (inside && now - lastMove > 700) target = 0.45;
    grow += (target - grow) * 0.04;
    var head = pts[0], px = head.x, py = head.y;
    head.x += (tx - head.x) * HEAD;
    head.y += (ty - head.y) * HEAD;
    var speed = Math.min(1, Math.hypot(head.x - px, head.y - py) / 18);
    for (var k = 1; k < N; k++) {
      pts[k].x += (pts[k - 1].x - pts[k].x) * CHAIN;
      pts[k].y += (pts[k - 1].y - pts[k].y) * CHAIN;
    }
    var layers = [];
    for (var n = 0; n < N; n++) {
      var f = n / (N - 1);
      var r = R * grow * (1 - f * 0.78) * (1 + speed * 0.25 * (1 - f));
      var a = (1 - f) * (1 - f) * grow;
      if (r < 1 || a < 0.01) continue;
      layers.push('radial-gradient(circle ' + r.toFixed(1) + 'px at ' + pts[n].x.toFixed(1) + 'px ' +
        pts[n].y.toFixed(1) + 'px, rgba(0,0,0,' + a.toFixed(3) + ') 0%, rgba(0,0,0,' +
        (a * 0.4).toFixed(3) + ') 45%, transparent 100%)');
    }
    var m = layers.length ? layers.join(',') : NONE;
    hot.style.webkitMaskImage = m;
    hot.style.maskImage = m;
    if (!inside && grow < 0.005) { running = false; return; }
    requestAnimationFrame(frame);
  }
  function start() { if (!running) { running = true; requestAnimationFrame(frame); } }

  window.addEventListener('pointermove', function (e) {
    tx = e.clientX; ty = e.clientY;
    if (!inside) {
      inside = true;
      if (grow < 0.01) pts.forEach(function (p) { p.x = tx; p.y = ty; });
    }
    target = 1;
    lastMove = performance.now();
    start();
  }, { passive: true });
  document.addEventListener('pointerleave', function () { inside = false; target = 0; start(); });
})();

// Cursor hover: over anything clickable, a translucent red tag opens off the
// cross's lower-right corner, naming where the click goes (data-cursor wins).
(function () {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  var tag = document.createElement('div');
  tag.className = 'cursor-tag caption';
  tag.setAttribute('aria-hidden', 'true');
  var txt = document.createElement('span');
  tag.appendChild(txt);
  document.body.appendChild(tag);
  var HOT = 'a, button, [role="button"]';
  function label(el) {
    var t = el.getAttribute('data-cursor') || el.getAttribute('aria-label') || el.textContent;
    t = (t || '').replace(/\s+/g, ' ').replace(/[→↗]/g, '').trim().toLowerCase();
    return t.length > 28 ? t.slice(0, 27) + '…' : t;
  }
  var last = null;
  window.addEventListener('pointermove', function (e) {
    tag.style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px)';
    var on = e.target.closest && e.target.closest(HOT);
    // No tag on labelled buttons or anything in the nav bar.
    if (on && (on.matches('.btn, .ho-mark') || on.closest('.header'))) on = null;
    if (on !== last) {
      last = on;
      if (on) txt.textContent = label(on);
      tag.classList.toggle('is-on', !!on);
    }
  }, { passive: true });
  document.addEventListener('pointerleave', function () { last = null; tag.classList.remove('is-on'); });
})();
