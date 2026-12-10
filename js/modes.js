// About, How it works: hovering (or focusing/tapping) a mode, in the diagram or its text,
// focuses that side: it intensifies and the other side recedes.
(function () {
  var sec = document.querySelector('.ab-modes');
  if (!sec) return;
  function focus(m) { if (m) sec.setAttribute('data-focus', m); else sec.removeAttribute('data-focus'); }
  sec.querySelectorAll('[data-mode]').forEach(function (el) {
    var m = el.getAttribute('data-mode');
    el.addEventListener('pointerenter', function () { focus(m); });
    el.addEventListener('pointerleave', function () { focus(null); });
    el.addEventListener('focus', function () { focus(m); });
    el.addEventListener('blur', function () { focus(null); });
    el.addEventListener('click', function () { focus(sec.getAttribute('data-focus') === m ? null : m); });
  });
})();
