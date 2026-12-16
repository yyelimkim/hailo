// MVP store: bag and favourites kept in localStorage, the lists that show them,
// site search, and forms that confirm without sending anything.
(function () {
  var LAMPS = {
    'hailo-lamp': { name: 'Hailo Lamp', img: 'assets/lamp-warmth.jpg', href: 'lamp.html', price: 189000 },
    'hailo-lamp-2': { name: 'Hailo Lamp 2', img: 'assets/lamp2-red.jpg', href: 'lamp2.html', price: 249000 }
  };
  var KEY = { bag: 'hailo-bag', fav: 'hailo-fav' };

  function won(n) { return '₩' + n.toLocaleString('en-US'); }
  // Ids from when there were two lamps map to the one lamp.
  function norm(id) { return /^lamp-0\d$/.test(id) ? 'hailo-lamp' : id; }
  function get(k) { try { return (JSON.parse(localStorage.getItem(k)) || []).map(norm); } catch (e) { return []; } }
  function set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  // Bag count on the header icon.
  function badge() {
    var n = get(KEY.bag).length;
    document.querySelectorAll('.actions a[href="bag.html"]').forEach(function (a) {
      if (n) a.setAttribute('data-count', n); else a.removeAttribute('data-count');
    });
  }

  // Product page: add to bag, toggle favourite.
  document.querySelectorAll('[data-add]').forEach(function (b) {
    var label = b.innerHTML;
    b.addEventListener('click', function () {
      var bag = get(KEY.bag); bag.push(b.dataset.add); set(KEY.bag, bag); badge();
      b.firstChild.nodeValue = 'Added ';
      setTimeout(function () { b.innerHTML = label; }, 1400);
    });
  });
  document.querySelectorAll('[data-fav]').forEach(function (b) {
    function paint() {
      var on = get(KEY.fav).indexOf(b.dataset.fav) > -1;
      b.setAttribute('aria-pressed', on); b.textContent = on ? 'Saved' : 'Favourite';
    }
    b.addEventListener('click', function () {
      var f = get(KEY.fav), i = f.indexOf(b.dataset.fav);
      if (i > -1) f.splice(i, 1); else f.push(b.dataset.fav);
      set(KEY.fav, f); paint();
    });
    paint();
  });

  // Bag / favourites lists.
  document.querySelectorAll('[data-list]').forEach(function (ul) {
    var kind = ul.dataset.list, wrap = ul.parentElement;
    function render() {
      var ids = get(KEY[kind]);
      ul.innerHTML = '';
      ids.forEach(function (id, i) {
        var L = LAMPS[id]; if (!L) return;
        var li = document.createElement('li');
        li.innerHTML = '<a class="media items-img" href="' + L.href + '"><img src="' + L.img + '" alt=""></a>' +
          '<a class="items-name" href="' + L.href + '">' + L.name + '</a>' +
          '<span class="caption">' + won(L.price) + '</span>' +
          '<button class="caption items-remove" type="button">Remove</button>';
        li.querySelector('button').addEventListener('click', function () {
          var cur = get(KEY[kind]); cur.splice(i, 1); set(KEY[kind], cur); render(); badge();
        });
        ul.appendChild(li);
      });
      var empty = !ul.children.length;
      wrap.querySelector('[data-empty]').hidden = !empty;
      var total = wrap.querySelector('[data-total]');
      if (total) {
        total.hidden = empty;
        var sum = ids.reduce(function (a, id) { return a + (LAMPS[id] ? LAMPS[id].price : 0); }, 0);
        total.querySelector('[data-sum]').textContent = won(sum);
      }
    }
    render();
  });

  // Search across the lamps and pages.
  var PAGES = [
    ['Hailo Lamp', 'lamp.html', 'hailo lamp light warmth buy'],
    ['About', 'about.html', 'story energy light warmth two modes o mode h mode on heat'],
    ['Journal', 'journal.html', 'stories news'],
    ['Showroom', 'showroom.html', 'visit address hours seoul appointment'],
    ['Contact', 'contact.html', 'email message write help'],
    ['Shipping', 'shipping.html', 'delivery tracking cost international'],
    ['Returns', 'returns.html', 'refund damage return'],
    ['Care guide', 'care.html', 'cleaning warmth placement service'],
    ['FAQ', 'faq.html', 'questions help'],
    ['Privacy', 'privacy.html', 'data legal'],
    ['Terms', 'terms.html', 'warranty orders prices legal']
  ];
  var q = document.querySelector('[data-search]'), out = document.querySelector('[data-results]');
  if (q && out) {
    var run = function () {
      var t = q.value.trim().toLowerCase();
      out.innerHTML = '';
      PAGES.filter(function (p) { return !t || (p[0] + ' ' + p[2]).toLowerCase().indexOf(t) > -1; })
        .forEach(function (p) {
          var li = document.createElement('li');
          li.innerHTML = '<a href="' + p[1] + '"><span>' + p[0] + '</span><span class="caption">' + p[1].replace('.html', '') + '</span></a>';
          out.appendChild(li);
        });
      if (!out.children.length) out.innerHTML = '<li class="body">No results.</li>';
    };
    q.addEventListener('input', run); run();
  }

  // Forms and buttons that only confirm (nothing is sent in the MVP).
  document.querySelectorAll('form[data-mvp]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var n = f.querySelector('[data-note]'); if (n) n.hidden = false;
      if (f.closest('.contact')) f.reset();
    });
  });
  document.querySelectorAll('[data-mvp-click]').forEach(function (b) {
    b.addEventListener('click', function () {
      var n = b.parentElement.querySelector('[data-note]') || b.closest('form, .items-wrap').querySelector('[data-note]');
      if (n) { n.textContent = b.dataset.mvpClick; n.hidden = false; }
    });
  });

  badge();
})();
