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

  var els = document.querySelectorAll('.caption, .btn');
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var t = e.target.matches('.intro-tagline') ? 3800 : e.target.closest('.intro') ? 2600 : 150;   // tagline: as it fades in
      setTimeout(function () { scramble(e.target); }, t);
      io.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -10% 0px' });

  els.forEach(function (el) {
    io.observe(el);
    if (el.matches('.btn')) el.addEventListener('mouseenter', function () { scramble(el); });
  });
  document.querySelectorAll('.card').forEach(function (card) {
    var price = card.querySelector('.caption');
    if (price) card.addEventListener('mouseenter', function () { scramble(price); });
  });
})();

// Hover fill on checkered titles: the solid copy (::after) shows in a spot that
// eases after the cursor and grows in, then shrinks away on leave.
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  document.querySelectorAll('.title--checkered[data-text]').forEach(function (el) {
    var x = 0, y = 0, tx = 0, ty = 0, r = 0, tr = 0, running = false;
    function frame() {
      x += (tx - x) * 0.14; y += (ty - y) * 0.14; r += (tr - r) * 0.12;
      el.style.setProperty('--mx', x.toFixed(1) + 'px');
      el.style.setProperty('--my', y.toFixed(1) + 'px');
      el.style.setProperty('--r', r.toFixed(1) + 'px');
      if (tr === 0 && r < 0.5) { running = false; el.style.setProperty('--r', '0px'); return; }
      requestAnimationFrame(frame);
    }
    function start() { if (!running) { running = true; requestAnimationFrame(frame); } }
    el.addEventListener('pointerenter', function (e) {
      var b = el.getBoundingClientRect();
      x = tx = e.clientX - b.left; y = ty = e.clientY - b.top;
      tr = Math.max(120, b.height * 1.4); start();
    });
    el.addEventListener('pointermove', function (e) {
      var b = el.getBoundingClientRect();
      tx = e.clientX - b.left; ty = e.clientY - b.top; start();
    });
    el.addEventListener('pointerleave', function () { tr = 0; start(); });
  });
})();
