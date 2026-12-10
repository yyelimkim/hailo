// About page spectrum: hover or focus a band to read its name, range and what it does.
(function () {
  var spec = document.querySelector('[data-spec]');
  if (!spec) return;
  var D = {
    xray:  ['X선', '0.01–10 nm', '보이지도, 느껴지지도 않는다. 물체를 그대로 통과한다.'],
    uv:    ['자외선', '10–380 nm', '보이지 않는다. 햇볕에 피부가 타는 이유.'],
    vis:   ['가시광선', '380–700 nm', '사람의 눈으로 볼 수 있는 유일한 빛. 헤일로는 적외선을 전기로 바꿔 이 빛을 만든다. → Mode 1 — Light'],
    ir:    ['적외선', '0.7–1000 µm', '아스트로파지가 내보내는 빛. 눈에 보이지 않고, 닿으면 열이 된다.'],
    near:  ['근적외선', '0.7–2.5 µm', '가시광선에 가장 가까워, 시야 끝에서 희미하게 보인다. Warmth 모드의 은은한 붉은빛.'],
    mid:   ['중적외선', '2.5–4.0 µm', '보이지 않는다. 물체에 닿는 순간 열이 된다. → Mode 2 — Warmth'],
    far:   ['원적외선', '4.0–1000 µm', '빛이 아닌 따뜻함으로만 느껴진다. → Mode 2 — Warmth'],
    micro: ['마이크로파', '1 mm–1 m', '음식을 데우고, 신호를 나른다.'],
    radio: ['전파', '1 m 이상', '라디오와 통신이 오가는 가장 긴 파장.']
  };
  var read = spec.querySelector('.spec-read');
  var R = read.querySelector('[data-r]'), N = read.querySelector('[data-n]'), T = read.querySelector('[data-t]');
  var rest = [R.textContent, N.textContent, T.textContent];
  var bands = spec.querySelectorAll('[data-k]');
  var hair = spec.querySelector('.spec-hair'), bar = spec.querySelector('.spec-bar');
  var cur = null;
  function show(k) {
    if (k === cur) return;
    cur = k;
    var d = k ? D[k] : rest;
    if (k) d = [d[1], d[0], d[2]];
    R.textContent = d[0]; N.textContent = d[1]; T.textContent = d[2];
    read.classList.remove('is-swap'); void read.offsetWidth; read.classList.add('is-swap');
    spec.classList.toggle('is-on', !!k);
    bands.forEach(function (b) {
      var hot = !!k && (b.dataset.k === k || (b.dataset.k === 'ir' && /near|mid|far/.test(k)) || (k === 'ir' && /near|mid|far/.test(b.dataset.k)));
      b.classList.toggle('is-hot', hot);
    });
  }
  bands.forEach(function (b) {
    b.addEventListener('pointerenter', function () { show(b.dataset.k); });
    b.addEventListener('focus', function () { show(b.dataset.k); });
    b.addEventListener('blur', function () { show(null); });
  });
  spec.addEventListener('pointerleave', function () { show(null); });
  bar.addEventListener('pointermove', function (e) {
    hair.style.transform = 'translateX(' + (e.clientX - bar.getBoundingClientRect().left) + 'px)';
  });
})();
