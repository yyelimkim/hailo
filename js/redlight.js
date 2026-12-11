// About page photos and videos: the same comet trail as the checkered titles (js/scramble.js):
// crisp round spots that follow the cursor in a lagging, shrinking chain and fade when it leaves.
// Inside the spots the picture takes a red tint (a red layer, blended as colour, masked by the trail).
(() => {
  const main = document.querySelector('main');
  if (!main) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const N = 9, HEAD = 0.07, CHAIN = 0.24;   // same values as the titles

  main.querySelectorAll('img:not(.ab-brand-img), video').forEach((media) => {   // not the Why Hailo backdrop
    const box = media.parentElement;
    if (getComputedStyle(box).position === 'static') box.style.position = 'relative';
    const tint = document.createElement('span');
    tint.className = 'redlight';
    tint.setAttribute('aria-hidden', 'true');
    media.after(tint);

    const pts = Array.from({ length: N }, () => ({ x: 0, y: 0 }));
    let tx = 0, ty = 0, grow = 0, target = 0, inside = false, running = false;
    function frame() {
      grow += (target - grow) * 0.06;
      const R = Math.min(170, box.getBoundingClientRect().height * 0.3);
      pts[0].x += (tx - pts[0].x) * HEAD; pts[0].y += (ty - pts[0].y) * HEAD;
      for (let i = 1; i < N; i++) {
        pts[i].x += (pts[i - 1].x - pts[i].x) * CHAIN;
        pts[i].y += (pts[i - 1].y - pts[i].y) * CHAIN;
      }
      const spot = [];
      for (let j = 0; j < N; j++) {
        const r = R * grow * (1 - (j / (N - 1)) * 0.78);
        if (r < 1 || grow < 0.05) continue;
        spot.push(`radial-gradient(circle ${r.toFixed(1)}px at ${pts[j].x.toFixed(1)}px ${pts[j].y.toFixed(1)}px, #000 0%, #000 62%, transparent 100%)`);   // softer edge than the titles
      }
      const m = spot.length ? spot.join(',') : 'linear-gradient(transparent, transparent)';
      tint.style.webkitMaskImage = m; tint.style.maskImage = m;
      if (!inside && grow < 0.01) { running = false; return; }
      requestAnimationFrame(frame);
    }
    const start = () => { if (!running) { running = true; requestAnimationFrame(frame); } };
    const at = (e) => { const b = box.getBoundingClientRect(); tx = e.clientX - b.left; ty = e.clientY - b.top; };
    box.addEventListener('pointerenter', (e) => {
      at(e); inside = true; target = 1;
      if (grow < 0.02) pts.forEach((p) => { p.x = tx; p.y = ty; });
      start();
    });
    box.addEventListener('pointermove', (e) => { at(e); start(); });
    box.addEventListener('pointerleave', () => { inside = false; target = 0; start(); });
  });
})();
