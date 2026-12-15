// Hero intro: sets per-element timing, then starts the CSS sequence.
// Order: guide lines draw → nodes land on them → HAILO outline draws → fills white → header.
(function () {
  var hero = document.querySelector('.intro');
  if (!hero) return;

  hero.querySelectorAll('path').forEach(function (p) { p.setAttribute('pathLength', '1'); });

  // Eased stagger: items start close together, then spread out (or the reverse).
  function easeOut(t) { return 1 - Math.pow(1 - t, 2); }
  function stagger(i, n, start, span) { return start + span * easeOut(n > 1 ? i / (n - 1) : 0); }
  var T = 0.65;   // speed: 1 = original timing, lower = faster
  hero.style.setProperty('--t', T);
  function set(el, name, sec) { el.style.setProperty(name, (sec * T).toFixed(3) + 's'); }

  // 1. Guides: straight bands grow both ways; diagonals sweep across.
  var bands = hero.querySelectorAll('.intro-guides .band');
  bands.forEach(function (g, i) {
    g.querySelectorAll('path').forEach(function (p) {
      set(p, '--d', stagger(i, bands.length, 0.1, 0.6));
      set(p, '--dur', 1.6);
    });
  });
  hero.querySelectorAll('.intro-guides .diag').forEach(function (g, i) {
    g.querySelectorAll('path').forEach(function (p) {
      set(p, '--d', 0.25 + i * 0.15);
      set(p, '--dur', 2.0);
    });
  });

  // 2. Nodes land once the lines are mostly drawn.
  var nodes = hero.querySelectorAll('.intro-nodes rect');
  nodes.forEach(function (r, i) { set(r, '--d', stagger(i, nodes.length, 1.35, 0.45)); });

  // 3. HAILO outline draws letter by letter, 4. then fills white.
  var line = hero.querySelectorAll('.intro-word-line .glyph');
  var fill = hero.querySelectorAll('.intro-word-fill path');
  line.forEach(function (g, li) {
    var d = stagger(li, line.length, 1.6, 0.6);
    var f = stagger(li, line.length, 3.1, 0.35);
    // Outline first; the checker boxes draw in once the outline is mostly done.
    g.querySelectorAll('path:not(.blk)').forEach(function (p, ci) {
      set(p, '--d', d + ci * 0.012);
      set(p, '--f', f);
    });
    g.querySelectorAll('path.blk').forEach(function (p, bi) {
      set(p, '--d', d + 1.35 + bi * 0.03);
      set(p, '--f', f);
    });
    // The black mask under the boxes waits for the boxes, or it cuts empty squares into the guides early.
    if (fill[li]) { set(fill[li], '--d', d + 1.35); set(fill[li], '--f', f); }
  });

  // 5. Header.
  set(hero, '--h', 3.7);

  // 6. Checkered settles, then fades into the solid Default word.
  set(hero, '--s', 5.8);   // after the slower fill has settled

  function play() {
    hero.classList.remove('is-playing');
    void hero.getBoundingClientRect(); // restart animations
    hero.classList.add('is-playing');
  }
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var solid = hero.querySelector('.intro-solid');
  var skel = hero.querySelector('.intro-xray');
  var word = hero.querySelector('.intro-word-solid');

  // Word wipe: the edge runs left → right across the word's box.
  //  toSkeleton false: skeleton → filled (load, H → O). true: filled → skeleton (O → H).
  //  grow: also size the word up from S0 (load only).
  var HOLD = 200, WIPE = 420, GROW = 700, S0 = 0.92, wipeId = 0;
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function easeOut3(t) { return 1 - Math.pow(1 - t, 3); }
  function clearWipe() {
    if (!solid || !skel) return;
    [solid, skel].forEach(function (el) { el.style.transform = el.style.clipPath = ''; });
    skel.style.webkitMaskImage = skel.style.maskImage = '';
    hero.classList.remove('is-loading', 'is-wordwipe');
  }
  function wipe(toSkeleton, grow, hold) {
    hero.classList.add('is-done');
    wipeId++; clearWipe();
    if (!solid || !skel || !word || reduce) return;
    if (grow) hero.classList.add('is-loading');
    hero.classList.add('is-wordwipe');
    skel.style.webkitMaskImage = skel.style.maskImage = 'none';
    var id = wipeId, t0 = performance.now(), H = hold == null ? HOLD : hold;
    var end = Math.max(grow ? GROW : 0, H + WIPE);
    function tick(now) {
      if (id !== wipeId) return;
      var t = now - t0;
      var s = grow ? S0 + (1 - S0) * easeOut3(Math.min(1, t / GROW)) : 1;
      [solid, skel].forEach(function (el) { el.style.transform = s === 1 ? '' : 'scale(' + s.toFixed(4) + ')'; });
      var b = word.getBoundingClientRect(), hb = hero.getBoundingClientRect();
      var pad = 40, x0 = b.left - hb.left - pad, x1 = b.right - hb.left + pad;
      var e = ease(Math.max(0, Math.min(1, (t - H) / WIPE)));
      var x = x0 + (x1 - x0) * e;
      // Transforms scale the clip too, so convert the edge back to unscaled px.
      var cx = hb.width / 2, ux = Math.max(0, cx + (x - cx) / s), rx = Math.max(0, hb.width - ux);
      var left = 'inset(0 ' + rx.toFixed(1) + 'px 0 0)', right = 'inset(0 0 0 ' + ux.toFixed(1) + 'px)';
      solid.style.clipPath = toSkeleton ? right : left;
      skel.style.clipPath = toSkeleton ? left : right;
      if (t < end) { requestAnimationFrame(tick); return; }
      clearWipe();
      window.dispatchEvent(new Event('resize'));   // re-seat the toggle on the settled word
    }
    requestAnimationFrame(tick);
  }

  // Mode switch, all at once and without blanking the hero:
  //  O → H: red fades in (CSS), the guide grid draws in as trim paths, the word wipes to its skeleton.
  //  H → O: red fades out, the grid rewinds, the word wipes back to filled.
  var toggle = hero.querySelector('.intro-toggle');
  var gridT = 0;
  function setMode(m) {
    var heat = m === 'heat';
    if (heat === hero.classList.contains('is-heat')) return;
    clearTimeout(gridT);
    hero.classList.remove('is-unwinding', 'is-winding');
    wipeId++; clearWipe();
    if (!reduce) {
      // Both word layers stay unmasked while the grid and skeleton draw in / rewind (CSS, intro pace).
      void hero.offsetWidth;   // restart the animation
      hero.classList.add(heat ? 'is-winding' : 'is-unwinding', 'is-wordwipe');
      if (skel) skel.style.webkitMaskImage = skel.style.maskImage = 'none';
      gridT = setTimeout(function () {
        hero.classList.remove('is-unwinding', 'is-winding');
        clearWipe();
      }, heat ? 2200 : 1900);
    }
    hero.classList.toggle('is-heat', heat);
    var art = hero.querySelector('.intro-art');
    if (art && heat) art.style.webkitMaskImage = art.style.maskImage = '';   // grid stays on in H mode
    if (toggle) toggle.setAttribute('aria-checked', String(heat));
  }
  if (toggle) toggle.addEventListener('click', function () {
    setMode(toggle.getAttribute('aria-checked') === 'true' ? 'on' : 'heat');
  });
  wipe(false, true);
})();

// Cursor reveal of the space image, with a comet-like trail.
// The head lags well behind the cursor; each trail point chases the one before it,
// so fast moves stretch into a tail that curls in behind the cursor and fades.
(function () {
  var hero = document.querySelector('.intro');
  var space = hero && hero.querySelector('.intro-space');
  var xray = hero && hero.querySelector('.intro-xray');
  var solidLayer = hero && hero.querySelector('.intro-solid');
  var art = hero && hero.querySelector('.intro-art');
  if (!space) return;
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var N = 9;              // trail points
  var HEAD = 0.045;       // head follow rate (lower = more delay)
  var CHAIN = 0.22;       // how tightly each point follows the previous one
  var R = 120;            // head radius, px
  var pts = [];
  for (var i = 0; i < N; i++) pts.push({ x: 0, y: 0 });

  var tx = 0, ty = 0, grow = 0, target = 0;
  var inside = false, lastMove = 0, running = false;

  function frame(now) {
    if (hero.classList.contains('is-wordwipe')) { requestAnimationFrame(frame); return; }
    if (inside && now - lastMove > 700) target = 0.45;      // resting: soft small glow
    grow += (target - grow) * 0.04;                          // slow fade in / out

    var head = pts[0];
    var px = head.x, py = head.y;
    head.x += (tx - head.x) * HEAD;
    head.y += (ty - head.y) * HEAD;
    var speed = Math.min(1, Math.hypot(head.x - px, head.y - py) / 18);

    for (var i = 1; i < N; i++) {
      pts[i].x += (pts[i - 1].x - pts[i].x) * CHAIN;
      pts[i].y += (pts[i - 1].y - pts[i].y) * CHAIN;
    }

    var layers = [];
    for (var j = 0; j < N; j++) {
      var f = j / (N - 1);                                   // 0 head → 1 tail end
      var r = R * grow * (1 - f * 0.78) * (1 + speed * 0.25 * (1 - f));
      var a = (1 - f) * (1 - f) * grow;
      if (r < 1 || a < 0.01) continue;
      layers.push('radial-gradient(circle ' + r.toFixed(1) + 'px at ' + pts[j].x.toFixed(1) + 'px ' +
        pts[j].y.toFixed(1) + 'px, rgba(0,0,0,' + a.toFixed(3) + ') 0%, rgba(0,0,0,' +
        (a * 0.85).toFixed(3) + ') 70%, transparent 100%)');   // firmer edge: less blurry
    }
    var m = layers.length ? layers.join(',') : 'linear-gradient(transparent, transparent)';
    // X-ray: same trail, but solid discs with a short soft edge so the letters
    // switch cleanly instead of blending white into grey.
    var xl = [];
    for (var k = 0; k < N; k++) {
      var fk = k / (N - 1), rk = R * 0.8 * grow * (1 - fk * 0.78);
      if (rk < 1 || grow < 0.05) continue;
      xl.push('radial-gradient(circle ' + rk.toFixed(1) + 'px at ' + pts[k].x.toFixed(1) + 'px ' +
        pts[k].y.toFixed(1) + 'px, #000 0%, #000 88%, transparent 100%)');
    }
    var xm = xl.length ? xl.join(',') : 'linear-gradient(transparent, transparent)';
    // Solid word: the inverse — opaque everywhere except the spots.
    var hl = [];
    for (var q = 0; q < N; q++) {
      var fq = q / (N - 1), rq = R * 0.8 * grow * (1 - fq * 0.78);
      if (rq < 1 || grow < 0.05) continue;
      hl.push('radial-gradient(circle ' + rq.toFixed(1) + 'px at ' + pts[q].x.toFixed(1) + 'px ' +
        pts[q].y.toFixed(1) + 'px, transparent 0%, transparent 88%, #000 100%)');
    }
    space.style.webkitMaskImage = m;
    space.style.maskImage = m;
    if (xray) { xray.style.webkitMaskImage = xm; xray.style.maskImage = xm; }
    if (art) { var am = hero.classList.contains('is-heat') ? '' : xm; art.style.webkitMaskImage = am; art.style.maskImage = am; }
    // H mode: the red filter on the idle video gets the same holes, so the trail shows it uncoloured.
    hero.style.setProperty('--spots', xm);
    hero.style.setProperty('--holes', hl.length ? hl.join(',') : 'none');
    hero.style.setProperty('--holes-comp', hl.map(function () { return 'intersect'; }).join(',') || 'add');
    hero.style.setProperty('--holes-wcomp', hl.map(function () { return 'source-in'; }).join(',') || 'source-over');
    if (solidLayer) {
      var hm = hl.length ? hl.join(',') : 'none';
      var comp = hl.map(function () { return 'intersect'; }).join(',');
      solidLayer.style.maskImage = hm;
      solidLayer.style.maskComposite = comp || '';
      solidLayer.style.webkitMaskImage = hm;
      solidLayer.style.webkitMaskComposite = hl.map(function () { return 'source-in'; }).join(',') || '';
    }

    if (!inside && grow < 0.005) { running = false; return; }
    requestAnimationFrame(frame);
  }
  function start() { if (!running) { running = true; requestAnimationFrame(frame); } }

  // No trail over the hero's controls (mode toggle, buttons): the glow fades while the pointer is on one.
  var CONTROLS = '.intro-toggle, .intro-cta a';
  hero.addEventListener('pointermove', function (e) {
    if (e.target.closest(CONTROLS)) {
      if (inside) { inside = false; target = 0; start(); }
      return;
    }
    var b = hero.getBoundingClientRect();
    tx = e.clientX - b.left;
    ty = e.clientY - b.top;
    if (!inside) {
      inside = true;
      if (grow < 0.01) pts.forEach(function (p) { p.x = tx; p.y = ty; });
    }
    target = 1;
    lastMove = performance.now();
    start();
  });
  hero.addEventListener('pointerleave', function () { inside = false; target = 0; start(); });
})();

// Keep the background videos (dim base, stars, cursor layer) on the same frame.
(function () {
  var v = document.querySelectorAll('.intro video');
  if (v.length < 2) return;
  var lead = v[0], rest = Array.prototype.slice.call(v, 1);
  function sync() {
    rest.forEach(function (f) { if (Math.abs(f.currentTime - lead.currentTime) > 0.08) f.currentTime = lead.currentTime; });
  }
  lead.addEventListener('seeked', sync);
  lead.addEventListener('playing', sync);
  setInterval(sync, 1000);
})();

// Nav appears only once the hero has scrolled out of view.
(function () {
  var hero = document.querySelector('.intro');
  if (!hero) { document.documentElement.classList.add('nav-on'); return; }
  new IntersectionObserver(function (e) {
    document.documentElement.classList.toggle('nav-on', !e[0].isIntersecting);
  }, { rootMargin: '-80px 0px 0px 0px' }).observe(hero);
})();

// Scroll morph: HAILO → H O → HO mark docked in the nav centre.
// P runs 0→1 as the hero scrolls away (P = 1 when the nav appears).
(function () {
  var hero = document.querySelector('.intro');
  var mark = document.querySelector('.ho-mark');
  if (!hero || !mark) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var sl = {};
  hero.querySelectorAll('.intro-word-solid .sl').forEach(function (p) { sl[p.classList[1].slice(3)] = p; });
  var fades = [sl.A, sl.I, sl.L];
  var guides = hero.querySelectorAll('.intro-guides, .intro-nodes');
  var xray = hero.querySelector('.intro-xray');
  var tagline = hero.querySelector('.intro-tagline');
  var modeToggle = hero.querySelector('.intro-toggle');
  var notes = hero.querySelectorAll('.intro-note');
  // Sit the tagline just above the word: measured from the A, which never moves.
  // The H-mode note's left edge sits on a guide line (the right line of the second vertical band).
  var noteH = hero.querySelector('.intro-note--h');
  var hGuide = hero.querySelector('.intro-guides path[d^="M319.6 436.8V1957"]');
  function placeNotes() {
    if (!noteH || !hGuide) return;
    noteH.style.left = (hGuide.getBoundingClientRect().left - hero.getBoundingClientRect().left) + 'px';
  }
  function placeTagline() {
    placeNotes();
    // The mode toggle takes the slogan's old spot, just above the word.
    if (modeToggle) modeToggle.style.top = (sl.A.getBoundingClientRect().top - hero.getBoundingClientRect().top - 28) + 'px';
    if (!tagline) return;
    tagline.style.top = (sl.A.getBoundingClientRect().top - hero.getBoundingClientRect().top) + 'px';
  }
  placeTagline();
  window.addEventListener('resize', placeTagline);
  var track = hero.closest('.intro-track');
  var NAV_H = 80, MARK_H = 40, VB_W = 378, VB_H = 232;

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  // Where H and O end up (SVG units): exactly on the HO mark's H and O outlines (Figma 78:291),
  // so the crossfade swaps identical silhouettes. Mark viewBox: x 1459…1837, y 718…950.
  var hb = sl.H.getBBox(), ob = sl.O.getBBox();
  var k = hb.height / 230;                               // mark H is 230 tall
  var cx = (hb.x + ob.x + ob.width) / 2;                 // keep the pair centred where H…O was
  var mx = cx - 378 * k / 2, my = hb.y - 1 * k;          // mark origin (viewBox 1459, 718)
  var hT = { x: mx + (1460 - 1459) * k, y: my + (719 - 718) * k, w: 173 * k, h: 230 * k };
  var oT = { x: mx + (1606.01 - 1459) * k, y: my + (719.88 - 718) * k, w: 231.29 * k, h: 229.9 * k };
  [sl.H, sl.O].forEach(function (p) { p.style.transformBox = 'view-box'; p.style.transformOrigin = '0 0'; });
  // Map box b onto box t, eased by e.
  function fit(b, t, e) {
    var w = b.width + (t.w - b.width) * e, h = b.height + (t.h - b.height) * e;
    var x = b.x + (t.x - b.x) * e, y = b.y + (t.y - b.y) * e;
    return 'translate(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px) scale(' + (w / b.width).toFixed(4) + ',' +
      (h / b.height).toFixed(4) + ') translate(' + (-b.x).toFixed(2) + 'px,' + (-b.y).toFixed(2) + 'px)';
  }

  var ticking = false;
  function update() {
    ticking = false;
    // Phase 1 (hero pinned): HAILO → H O → HO mark at full size.
    // Phase 2 (hero scrolls away): the mark shrinks into the nav centre.
    var pin = track ? track.offsetHeight - hero.offsetHeight : 0;
    var y = window.scrollY;
    var p1 = pin > 0 ? clamp(y / pin) : 1;
    var e1 = ease(clamp(p1 / 0.7));
    var swap = clamp((p1 - 0.7) / 0.25);               // H O → mark crossfade
    var e2 = ease(clamp((y - pin) / Math.max(1, hero.offsetHeight - NAV_H)));
    var P = pin > 0 ? (y < pin ? p1 * 0.5 : 0.5 + 0.5 * e2) : e2;

    fades.forEach(function (p) { p.style.opacity = 1 - e1; });
    if (tagline) tagline.style.translate = '0 ' + (-40 * e1).toFixed(1) + 'px', tagline.style.opacity = '';
    if (tagline) tagline.style.filter = 'opacity(' + (1 - e1).toFixed(3) + ')';
    notes.forEach(function (n) { n.style.filter = 'opacity(' + (1 - e1).toFixed(3) + ')'; });
    if (modeToggle) {
      modeToggle.style.translate = '0 ' + (-40 * e1).toFixed(1) + 'px';
      modeToggle.style.filter = 'opacity(' + (1 - e1).toFixed(3) + ')';
      modeToggle.style.visibility = e1 > 0.98 ? 'hidden' : '';
    }
    sl.H.style.transform = fit(hb, hT, e1);
    sl.O.style.transform = fit(ob, oT, e1);
    sl.H.style.opacity = sl.O.style.opacity = 1 - swap;
    guides.forEach(function (g) { g.style.opacity = 1 - e1; });
    if (xray) xray.style.opacity = 1 - e1;

    // Mark: from the merged H's box to the nav centre.
    var r = sl.H.getBoundingClientRect();
    var s0 = r.height / 230, x0 = r.left - s0, y0 = r.top - s0;
    var s1 = MARK_H / VB_H, x1 = window.innerWidth / 2 - VB_W * s1 / 2, y1 = (NAV_H - MARK_H) / 2;
    var s = s0 + (s1 - s0) * e2, x = x0 + (x1 - x0) * e2, y = y0 + (y1 - y0) * e2;
    mark.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + s.toFixed(4) + ')';
    mark.style.opacity = swap;
    mark.classList.toggle('is-docked', e2 >= 1);
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  update();

  mark.addEventListener('click', function (e) { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
})();

