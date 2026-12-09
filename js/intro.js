// Hero intro: sets per-element timing, then starts the CSS sequence.
(function () {
  var hero = document.querySelector('.intro');
  if (!hero) return;

  hero.querySelectorAll('path').forEach(function (p) { p.setAttribute('pathLength', '1'); });

  // 1. Guides: diagonals sweep first and slowest, then the bands one after another.
  var guides = hero.querySelectorAll('.intro-guides > g');
  guides.forEach(function (g, i) {
    var diagonal = g.hasAttribute('transform');
    g.querySelectorAll('path').forEach(function (p) {
      p.style.setProperty('--d', (diagonal ? i * 0.12 : 0.2 + i * 0.09) + 's');
      p.style.setProperty('--dur', (diagonal ? 1.7 : 1.2) + 's');
    });
  });

  // 2. Nodes land where the guides cross.
  hero.querySelectorAll('.intro-nodes rect').forEach(function (r, i) {
    r.style.setProperty('--d', (1.15 + i * 0.06) + 's');
  });

  // 3. HAILO skeleton draws letter by letter, 4. then fills white.
  hero.querySelectorAll('.intro-word .glyph').forEach(function (g, li) {
    g.querySelectorAll('path').forEach(function (p, ci) {
      p.style.setProperty('--d', (1.45 + li * 0.14 + ci * 0.006) + 's');
      p.style.setProperty('--f', (2.85 + li * 0.08) + 's');
    });
  });

  // 5. Header comes in last.
  hero.style.setProperty('--h', '3.4s');

  function play() {
    hero.classList.remove('is-playing');
    void hero.getBoundingClientRect(); // restart animations
    hero.classList.add('is-playing');
  }
  play();

  var replay = hero.querySelector('.intro-replay');
  if (replay) replay.addEventListener('click', play);
})();
