// Hero intro: sets per-element timing, then starts the CSS sequence.
// Order: nodes land → guides grow out of them → HAILO outline draws → fills white → header.
(function () {
  var hero = document.querySelector('.intro');
  if (!hero) return;

  hero.querySelectorAll('path').forEach(function (p) { p.setAttribute('pathLength', '1'); });

  // Eased stagger: items start close together, then spread out (or the reverse).
  function easeOut(t) { return 1 - Math.pow(1 - t, 2); }
  function stagger(i, n, start, span) { return start + span * easeOut(n > 1 ? i / (n - 1) : 0); }
  function set(el, name, sec) { el.style.setProperty(name, sec.toFixed(3) + 's'); }

  // 1. Nodes.
  var nodes = hero.querySelectorAll('.intro-nodes rect');
  nodes.forEach(function (r, i) { set(r, '--d', stagger(i, nodes.length, 0.15, 0.5)); });

  // 2. Guides: straight bands grow both ways out of their node; diagonals sweep across.
  var bands = hero.querySelectorAll('.intro-guides .band');
  bands.forEach(function (g, i) {
    g.querySelectorAll('path').forEach(function (p) {
      set(p, '--d', stagger(i, bands.length, 0.35, 0.9));
      set(p, '--dur', 1.9);
    });
  });
  hero.querySelectorAll('.intro-guides .diag').forEach(function (g, i) {
    g.querySelectorAll('path').forEach(function (p) {
      set(p, '--d', 0.6 + i * 0.18);
      set(p, '--dur', 2.4);
    });
  });

  // 3. HAILO outline draws letter by letter, 4. then fills white.
  var line = hero.querySelectorAll('.intro-word-line .glyph');
  var fill = hero.querySelectorAll('.intro-word-fill path');
  line.forEach(function (g, li) {
    var d = stagger(li, line.length, 1.6, 0.6);
    var f = stagger(li, line.length, 3.1, 0.35);
    g.querySelectorAll('path').forEach(function (p, ci) {
      set(p, '--d', d + ci * 0.012);
      set(p, '--f', f);
    });
    if (fill[li]) { set(fill[li], '--d', d); set(fill[li], '--f', f); }
  });

  // 5. Header.
  set(hero, '--h', 3.7);

  function play() {
    hero.classList.remove('is-playing');
    void hero.getBoundingClientRect(); // restart animations
    hero.classList.add('is-playing');
  }
  play();

  var replay = hero.querySelector('.intro-replay');
  if (replay) replay.addEventListener('click', play);
})();

// Cursor reveal of the space image. The spot eases toward the cursor and
// grows while the pointer moves, shrinking back when it rests or leaves.
(function () {
  var hero = document.querySelector('.intro');
  var space = hero && hero.querySelector('.intro-space');
  if (!space) return;
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var MAX_R = 260;                 // px, spot radius while moving
  var x = 0, y = 0, tx = 0, ty = 0, r = 0, tr = 0;
  var inside = false, lastMove = 0, running = false;

  function tick(now) {
    if (inside && now - lastMove > 600) tr = MAX_R * 0.55;   // resting: smaller spot
    x += (tx - x) * 0.12;
    y += (ty - y) * 0.12;
    r += (tr - r) * 0.08;
    space.style.setProperty('--mx', x.toFixed(1) + 'px');
    space.style.setProperty('--my', y.toFixed(1) + 'px');
    space.style.setProperty('--r', r.toFixed(1) + 'px');
    if (Math.abs(tr - r) < 0.5 && Math.abs(tx - x) < 0.5 && Math.abs(ty - y) < 0.5 && !inside) {
      running = false;
      return;
    }
    requestAnimationFrame(tick);
  }
  function start() { if (!running) { running = true; requestAnimationFrame(tick); } }

  hero.addEventListener('pointermove', function (e) {
    var b = hero.getBoundingClientRect();
    tx = e.clientX - b.left;
    ty = e.clientY - b.top;
    if (!inside) { x = tx; y = ty; inside = true; }
    tr = MAX_R;
    lastMove = performance.now();
    start();
  });
  hero.addEventListener('pointerleave', function () { inside = false; tr = 0; start(); });
})();
