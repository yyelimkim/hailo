// Mono text "seeding": characters flicker through random glyphs, then settle
// left to right. Runs when the text scrolls into view, and again on hover for
// buttons. Monospace keeps the width steady while it flickers.
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var GLYPHS = 'ABCDEFGHJKLMNPRSTUVXYZ0123456789#%&*+=/<>_';
  var STEP = 28;      // ms between characters settling
  var FLICKER = 45;   // ms between random glyph swaps
  var LEAD = 260;     // ms of pure flicker before the first character settles

  function textNodes(el) {
    var out = [], walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) if (walk.currentNode.nodeValue.trim()) out.push(walk.currentNode);
    return out;
  }

  function scramble(el) {
    if (el._scrambling) return;
    el._scrambling = true;
    var nodes = textNodes(el);
    var originals = nodes.map(function (n) { return n._orig || (n._orig = n.nodeValue); });
    var total = originals.reduce(function (s, t) { return s + t.length; }, 0);
    var settle = [];
    for (var i = 0; i < total; i++) settle.push(LEAD + i * STEP + Math.random() * 90);
    var t0 = performance.now(), lastSwap = 0, rand = [];

    function frame(now) {
      var t = now - t0, swap = now - lastSwap > FLICKER, k = 0, done = true;
      if (swap) lastSwap = now;
      nodes.forEach(function (n, ni) {
        var src = originals[ni], out = '';
        for (var c = 0; c < src.length; c++, k++) {
          var ch = src[c];
          if (ch === ' ' || t >= settle[k]) { out += ch; continue; }
          done = false;
          if (swap || !rand[k]) rand[k] = GLYPHS[(Math.random() * GLYPHS.length) | 0];
          out += /[a-z]/.test(ch) ? rand[k].toLowerCase() : rand[k];
        }
        n.nodeValue = out;
      });
      if (done) { el._scrambling = false; return; }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  // Short labels only: no Korean text and no long passages (e.g. the credits note).
  var els = Array.prototype.filter.call(document.querySelectorAll('.caption, .btn, .intro-note'), function (el) {
    var t = el.textContent.trim();
    return !el.closest('[lang="ko"]') && !/[\uac00-\ud7a3]/.test(t) && t.length <= 60;
  });
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var t = e.target.matches('.intro-note') ? 1650 : e.target.closest('.intro') ? 2600 : 150;   // hero notes: as they fade in after the load wipe
      setTimeout(function () { scramble(e.target); }, t);
      io.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -10% 0px' });

  els.forEach(function (el) {
    io.observe(el);
    if (el.matches('.btn, .intro-note')) el.addEventListener('mouseenter', function () { scramble(el); });
  });
  document.querySelectorAll('.card').forEach(function (card) {
    var price = card.querySelector('.caption');
    if (price) card.addEventListener('mouseenter', function () { scramble(price); });
  });
})();

// Checkered titles, like the hero word: a comet trail follows the cursor (same
// follow and fade as the hero), showing the checkered copy (::after, --spot) and
// cutting the solid copy (::before, --hole) away under it.
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  var N = 9, HEAD = 0.07, CHAIN = 0.24;
  document.querySelectorAll('.title--checkered[data-text]').forEach(function (el) {
    var pts = [], tx = 0, ty = 0, grow = 0, target = 0, inside = false, running = false;
    for (var i = 0; i < N; i++) pts.push({ x: 0, y: 0 });
    function frame() {
      grow += (target - grow) * 0.06;
      var R = Math.min(170, el.getBoundingClientRect().height * 0.55);
      pts[0].x += (tx - pts[0].x) * HEAD; pts[0].y += (ty - pts[0].y) * HEAD;
      for (var i = 1; i < N; i++) {
        pts[i].x += (pts[i - 1].x - pts[i].x) * CHAIN;
        pts[i].y += (pts[i - 1].y - pts[i].y) * CHAIN;
      }
      var spot = [], hole = [];
      for (var j = 0; j < N; j++) {
        var r = R * grow * (1 - (j / (N - 1)) * 0.78);
        if (r < 1 || grow < 0.05) continue;
        var at = 'circle ' + r.toFixed(1) + 'px at ' + pts[j].x.toFixed(1) + 'px ' + pts[j].y.toFixed(1) + 'px';
        spot.push('radial-gradient(' + at + ', #000 0%, #000 88%, transparent 100%)');
        hole.push('radial-gradient(' + at + ', transparent 0%, transparent 88%, #000 100%)');
      }
      if (spot.length) {
        el.style.setProperty('--spot', spot.join(','));
        el.style.setProperty('--hole', hole.join(','));
        el.style.setProperty('--hole-c', hole.map(function () { return 'intersect'; }).join(','));
        el.style.setProperty('--hole-wc', hole.map(function () { return 'source-in'; }).join(','));
      } else {
        ['--spot', '--hole', '--hole-c', '--hole-wc'].forEach(function (v) { el.style.removeProperty(v); });
      }
      if (!inside && grow < 0.01) { running = false; return; }
      requestAnimationFrame(frame);
    }
    function start() { if (!running) { running = true; requestAnimationFrame(frame); } }
    function at(e) { var b = el.getBoundingClientRect(); tx = e.clientX - b.left; ty = e.clientY - b.top; }
    el.addEventListener('pointerenter', function (e) {
      at(e); inside = true; target = 1;
      if (grow < 0.02) pts.forEach(function (p) { p.x = tx; p.y = ty; });
      start();
    });
    el.addEventListener('pointermove', function (e) { at(e); start(); });
    el.addEventListener('pointerleave', function () { inside = false; target = 0; start(); });
  });
})();
