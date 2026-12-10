// Scroll reveal: images unmask upward and settle from a slight zoom; text rises and fades in.
// Elements in the same row are staggered by their order.
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var groups = [
    ['.hero > .media', 'img'],
    ['.section-title', 'text'],
    ['.about-head > *, .about-copy > *, .about-rows .about-index, .about-list li', 'text'],
    ['.about-photo > img, .about-light-img', 'img'],
    ['.about-light-no, .about-light-line', 'text'],
    ['.bestsellers .card-img, .interior-photo', 'img'],
    ['.card-meta, .note', 'text'],
    ['.doc .about-index, .doc-list li, .form-row .about-index, .form > *, .form-aside, .items-row .about-index', 'text'],
    ['.pdp-info > *, .pdp-other .about-index, .entry-meta', 'text'],
    ['.pdp-media, .entry-media', 'img'],
    ['.ab-hero > .about-index, .ab-hero-title, .ab-hero-copy > *, .ab-sec > .about-index, .ab-h, .ab-statement, .ab-copy > *, .ab-steps li, .ab-mode > *, .ab-orbit, .ab-brand-inner > *, .ab-credits > *', 'text'],
    ['.ab-fig .media, .ab-band, .ab-capsule-photo > img', 'img'],
    ['.spec-row', 'text'],
    ['.footer-news, .footer-col', 'text'],
    ['.footer-logo', 'text'],
    ['.footer-bottom', 'text', true],   // last row: watch the footer, it never gets far enough up
  ];
  // Clipped images report no intersection, so images are watched through their
  // parent element; text is watched directly.
  var byAnchor = new Map();
  groups.forEach(function (g) {
    document.querySelectorAll(g[0]).forEach(function (el) {
      el.classList.add('reveal', 'reveal--' + g[1]);
      var anchor = (g[1] === 'img' || g[2]) ? el.parentElement : el;
      if (!byAnchor.has(anchor)) byAnchor.set(anchor, []);
      byAnchor.get(anchor).push(el);
    });
  });

  var io = new IntersectionObserver(function (entries) {
    var entering = [];
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      entering = entering.concat(byAnchor.get(e.target) || []);
      io.unobserve(e.target);
    });
    // stagger elements that enter together, left to right
    entering.sort(function (a, b) { return a.getBoundingClientRect().left - b.getBoundingClientRect().left; });
    entering.forEach(function (el, i) {
      el.style.setProperty('--rd', (i * 0.09).toFixed(2) + 's');
      el.classList.add('is-in');
    });
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0 });

  byAnchor.forEach(function (_, anchor) { io.observe(anchor); });
})();
