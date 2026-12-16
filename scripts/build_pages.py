"""Builds the inner pages (MVP) from about.html's header and footer.

    python3 scripts/build_pages.py

Each page is a <main> body dropped into the shared shell, so header, footer,
cursor, grid and reveal behave exactly as on the about page. Edit the copy here
and rebuild; about.html itself is not touched.
"""
import pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
about = (ROOT / 'about.html').read_text()
head, rest = about.split('<main class="page about">', 1)
foot = rest.split('</main>', 1)[1]
foot = foot.replace('<script src="js/grid.js', '<script src="js/store.js?v=8"></script>\n  <script src="js/grid.js', 1)

ARROW = '<svg viewBox="0 0 24 24"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>'
CORNER = '<svg viewBox="0 0 24 24"><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg>'


def page(name, title, main_class, body):
    h = re.sub(r'<title>.*?</title>', '<title>%s — Hailo</title>' % title, head)
    (ROOT / name).write_text(h + '<main class="page about inner %s">\n' % main_class + body + '\n  </main>' + foot)


def header(index, title, data_text=None):
    dt = (data_text or title).replace('<br>', '&#10;')
    return ('    <section class="grid about-head">\n'
            '      <p class="caption about-index">%s</p>\n'
            '      <h1 class="title title--checkered about-title" data-text="%s">%s</h1>\n'
            '    </section>\n') % (index, dt, title)


def rows(index, items, ko=False):
    """Ruled rows: number, heading, text (the about page's two-modes list, with room for prose)."""
    li = ''.join('        <li><span class="caption">%02d</span><h2 class="doc-h">%s</h2><p class="body">%s</p></li>\n'
                 % (i + 1, h, t) for i, (h, t) in enumerate(items))
    return ('    <section class="grid doc">\n      <p class="caption about-index">%s</p>\n'
            '      <ol class="doc-list">\n%s      </ol>\n    </section>\n') % (index, li)


# ---- Lamps ---------------------------------------------------------------
def media(f, label):
    """The lamp's main media: the render video where there is one, else the photo."""
    if f.endswith('.mp4'):
        return f'<video src="assets/{f}" autoplay muted loop playsinline preload="auto" aria-label="{label}"></video>'
    return f'<img src="assets/{f}" alt="{label}">'

# One design: the Hailo Lamp.
body = f'''    <section class="grid pdp">
      <div class="pdp-gallery">
        <div class="media pdp-media">{media('lamp-render.mp4', 'Hailo Lamp')}</div>
        <div class="media pdp-media pdp-media--detail"><img src="assets/lamp-warmth.jpg" alt="Hailo Lamp in H mode: a soft red ring of infrared light on a nightstand"></div>
        <div class="media pdp-media pdp-media--detail"><img src="assets/lamp-hands.jpg" alt="Hailo Lamp in O mode, held in both hands" loading="lazy"></div>
      </div>
      <div class="pdp-info">
        <p class="caption about-index">(01) — Lamp</p>
        <h1 class="title title--checkered pdp-title" data-text="HAILO LAMP">HAILO LAMP</h1>
        <p class="caption pdp-price">₩189,000</p>
        <p class="subtitle pdp-slogan" lang="ko">하나의 에너지에서<br>빛과 온기로</p>
        <p class="body pdp-copy">One source of energy, two kinds of light. O mode (on) fills the room with light you see. H mode (heat) dims to a soft infrared glow, light you barely see but feel as warmth.</p>
        <dl class="pdp-specs">
          <div><dt class="label">Materials</dt><dd class="caption">—</dd></div>
          <div><dt class="label">Dimensions</dt><dd class="caption">180 × 180 × 420 mm</dd></div>
          <div><dt class="label">Weight</dt><dd class="caption">2.4 kg</dd></div>
          <div><dt class="label">Power</dt><dd class="caption">40 W</dd></div>
          <div><dt class="label">Cable</dt><dd class="caption">2.0 m, fabric</dd></div>
        </dl>
        <div class="pdp-actions">
          <button class="btn" type="button" data-add="hailo-lamp">Add to bag {ARROW}</button>
          <button class="btn btn--outline" type="button" data-fav="hailo-lamp" aria-pressed="false">Favourite</button>
        </div>
      </div>
    </section>

    <section class="grid about-rows">
      <p class="caption about-index">(02) — Two modes</p>
      <ol class="about-list">
        <li><span class="caption">01</span><span class="subtitle">O mode</span><p class="body" lang="ko">보이는 빛으로 밝히고,</p></li>
        <li><span class="caption">02</span><span class="subtitle">H mode</span><p class="body" lang="ko">보이지 않는 빛은 온기를 전한다.</p></li>
      </ol>
    </section>

    <!-- 3D: the model from Blender (assets/hailo-lamp.glb), turnable, with both modes -->
    <section class="grid pdp-3d-sec">
      <p class="caption about-index">(03) — In 3D</p>
      <div class="pdp-3d" data-lamp3d data-mode="light">
        <canvas aria-label="Hailo Lamp, 3D model. Drag to turn it."></canvas>
        <p class="caption pdp-3d-hint">Drag to turn</p>
        <div class="pdp-3d-modes" role="group" aria-label="Mode">
          <button class="btn btn--outline" type="button" data-mode3d="light" aria-pressed="true">O mode</button>
          <button class="btn btn--outline" type="button" data-mode3d="warmth" aria-pressed="false">H mode</button>
        </div>
      </div>
    </section>

    <!-- Product shots -->
    <section class="grid pdp-shots">
      <p class="caption about-index">(04) — Product shots</p>
      <div class="media pdp-shot pdp-shot--a"><img src="assets/lamp-plinth.jpg" alt="Hailo Lamp in O mode on a concrete plinth" loading="lazy" style="object-position: 48% 50%"></div>
      <div class="media pdp-shot pdp-shot--b"><img src="assets/lamp-hands.jpg" alt="Hailo Lamp in O mode, held in both hands" loading="lazy"></div>
      <div class="pdp-shot-note">
        <p class="body" lang="ko">O Mode 는 방을 고르게 밝히는 무드등으로 사용된다.</p>
      </div>
      <div class="media pdp-shot pdp-shot--wide"><img src="assets/lamp-bedside-reach.jpg" alt="A hand reaching for the Hailo Lamp in H mode on a bedside table" loading="lazy"></div>
      <div class="pdp-shot-note pdp-shot-note--heat">
        <p class="body" lang="ko">H Mode 는 상단의 링이 붉게 빛나며, 눈에 보이지 않는 적외선으로 곁에 온기를 전한다.</p>
      </div>
      <div class="media pdp-shot pdp-shot--c"><img src="assets/lamp-shelf.jpg" alt="A hand setting the Hailo Lamp, in H mode, on a wooden shelf" loading="lazy" style="object-position: 50% 50%"></div>
      <div class="media pdp-shot pdp-shot--d"><img src="assets/lamp-red-glow.jpg?v=2" alt="Hailo Lamp in H mode in the dark, the top ring glowing red" loading="lazy" style="object-position: 50% 10%"></div>
    </section>'''
body += '''
    <script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/"}}</script>
    <script type="module" src="js/lamp3d.js?v=23"></script>'''
page('lamp.html', 'Hailo Lamp', 'product', body)

# Lamp 2: the same lamp on a body, base and stand. Lamp 1 screws onto it.
body = f'''    <section class="grid pdp">
      <div class="pdp-gallery">
        <div class="media pdp-media"><img src="assets/lamp2-red.jpg" alt="Hailo Lamp 2 at night, glowing red" class="pos-shade"></div>
        <div class="media pdp-media pdp-media--detail"><img src="assets/lamp2-connector.jpg" alt="The threaded joint where Lamp 1 attaches to the Lamp 2 body" style="object-position: 50% 40%"></div>
        <div class="media pdp-media pdp-media--detail"><img src="assets/lamp2-warm.jpg" alt="Hailo Lamp 2 in a sunlit living room, glowing warm white" loading="lazy" class="pos-shade"></div>
      </div>
      <div class="pdp-info">
        <p class="caption about-index">(01) — Lamp 2</p>
        <h1 class="title title--checkered pdp-title" data-text="HAILO LAMP 2">HAILO LAMP 2</h1>
        <p class="caption pdp-price">₩249,000</p>
        <p class="body pdp-copy">The Hailo Lamp on a body, base and stand. Lamp 1 screws onto the stand and becomes a floor lamp, with the same two modes: O mode for light you see, H mode for warmth you feel.</p>
        <dl class="pdp-specs">
          <div><dt class="label">Fits</dt><dd class="caption">Hailo Lamp (Lamp 1)</dd></div>
          <div><dt class="label">Materials</dt><dd class="caption">—</dd></div>
          <div><dt class="label">Dimensions</dt><dd class="caption">—</dd></div>
          <div><dt class="label">Weight</dt><dd class="caption">—</dd></div>
        </dl>
        <div class="pdp-actions">
          <button class="btn" type="button" data-add="hailo-lamp-2">Add to bag {ARROW}</button>
          <button class="btn btn--outline" type="button" data-fav="hailo-lamp-2" aria-pressed="false">Favourite</button>
        </div>
      </div>
    </section>

    <!-- 3D: the stand model (assets/hailo-stand.glb), turnable, with both modes -->
    <section class="grid pdp-3d-sec">
      <p class="caption about-index">(02) — In 3D</p>
      <div class="pdp-3d" data-lamp3d data-mode="light" data-model="assets/hailo-stand.glb" data-heat="none">
        <canvas aria-label="Hailo Lamp 2, 3D model. Drag to turn it."></canvas>
        <p class="caption pdp-3d-hint">Drag to turn</p>
        <div class="pdp-3d-modes" role="group" aria-label="Mode">
          <button class="btn btn--outline" type="button" data-mode3d="light" aria-pressed="true">O mode</button>
          <button class="btn btn--outline" type="button" data-mode3d="warmth" aria-pressed="false">H mode</button>
        </div>
      </div>
    </section>'''
body += '''
    <script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/"}}</script>
    <script type="module" src="js/lamp3d.js?v=23"></script>'''
page('lamp2.html', 'Hailo Lamp 2', 'product', body)

# ---- Journal -------------------------------------------------------------
entries = [
    ('space.jpg', '14.11.2026', 'One energy, two lights', 'Where the idea for Hailo started: a single source, split into what you see and what you feel.'),
    ('parts-metal.png', '28.10.2026', 'Inside the Hailo Lamp', 'The parts, the finishes, and the hours of testing behind the lamp.'),
    ('lamp-warmth.jpg', '09.10.2026', 'Evenings with the Hailo Lamp', 'How a room changes once the light settles in it.'),
]
ent = ''.join(f'''      <article class="entry entry--{i + 1}">
        <div class="media entry-media"><img src="assets/{img}" alt=""></div>
        <div class="entry-meta">
          <p class="caption entry-date">{d} · Coming soon</p>
          <h2 class="doc-h">{t}</h2>
          <p class="body">{x}</p>
        </div>
      </article>
''' for i, (img, d, t, x) in enumerate(entries))
page('journal.html', 'Journal', 'journal',
     header('(01) — Journal', 'JOURNAL') + '    <section class="grid entries">\n' + ent + '    </section>')

# ---- Showroom ------------------------------------------------------------
page('showroom.html', 'Showroom', 'showroom', header('(01) — Showroom', 'SEE IT<br>IN PERSON') + f'''
    <section class="grid about-split">
      <div class="about-copy">
        <p class="body">The lamp is on in the showroom, so you can see the glow and feel the warmth before you buy.</p>
        <dl class="pdp-specs">
          <div><dt class="label">Address</dt><dd class="caption">00, Street name, Seoul</dd></div>
          <div><dt class="label">Hours</dt><dd class="caption">Tue–Sun · 12:00–19:00</dd></div>
          <div><dt class="label">Visits</dt><dd class="caption">By appointment</dd></div>
        </dl>
        <div class="pdp-actions"><a class="btn" href="contact.html">Book a visit {ARROW}</a></div>
      </div>
      <div class="media about-photo">
        <img src="assets/lamp-warmth.jpg" alt="Hailo Lamp in the showroom">
        <span class="about-corner" aria-hidden="true"></span>
      </div>
    </section>''')

# ---- Contact -------------------------------------------------------------
page('contact.html', 'Contact', 'contact', header('(01) — Contact', 'WRITE TO US') + '''
    <section class="grid form-row">
      <p class="caption about-index">(02) — Message</p>
      <form class="form" data-mvp>
        <label class="field"><span class="label">Name</span><input name="name" autocomplete="name" required></label>
        <label class="field"><span class="label">Email</span><input name="email" type="email" autocomplete="email" required></label>
        <label class="field"><span class="label">Order number (optional)</span><input name="order"></label>
        <label class="field"><span class="label">Message</span><textarea name="message" rows="5" required></textarea></label>
        <div class="pdp-actions"><button class="btn" type="submit">Send ''' + ARROW + '''</button></div>
        <p class="caption form-note" data-note hidden>Thank you. We'll write back soon.</p>
      </form>
      <dl class="pdp-specs form-aside">
        <div><dt class="label">Email</dt><dd class="caption">hello@—</dd></div>
        <div><dt class="label">Showroom</dt><dd class="caption"><a href="showroom.html">00, Street name, Seoul</a></dd></div>
        <div><dt class="label">Help</dt><dd class="caption"><a href="faq.html">FAQ</a> · <a href="shipping.html">Shipping</a> · <a href="returns.html">Returns</a></dd></div>
      </dl>
    </section>''')

# ---- Help and legal (ruled rows) -----------------------------------------
page('shipping.html', 'Shipping', 'help', header('(01) — Help', 'SHIPPING') + rows('(02) — Delivery', [
    ('Where we ship', 'The lamp ships across Korea, and to most countries in Asia, Europe and North America.'),
    ('Delivery time', 'Each lamp is assembled and tested by hand. Allow 3–5 working days in Korea, 7–14 elsewhere.'),
    ('Cost', 'Free within Korea. International delivery from ₩25,000, shown at checkout before you pay.'),
    ('Tracking', 'A tracking link is sent by email the day your lamp leaves the studio.'),
]))
page('returns.html', 'Returns', 'help', header('(01) — Help', 'RETURNS') + rows('(02) — Returns', [
    ('Window', 'Return an unused lamp within 14 days of delivery, in its original packaging.'),
    ('How to return', 'Write to us from the <a href="contact.html">contact page</a> with your order number, and we’ll send a label.'),
    ('Refunds', 'Refunds go to the original payment method within 5 working days of the lamp reaching us.'),
    ('Damage in transit', 'If a lamp arrives damaged, tell us within 48 hours and we’ll replace it.'),
]))
page('care.html', 'Care guide', 'help', header('(01) — Help', 'CARE GUIDE', 'CARE GUIDE') + rows('(02) — Care', [
    ('Cleaning', 'Switch off and let the lamp cool, then wipe it with a dry, soft cloth. No sprays or solvents.'),
    ('H mode', 'The warm side is meant to be felt, not touched. Keep fabric and paper at least 30 cm away.'),
    ('Placement', 'Indoors only, on a flat, stable surface, away from water.'),
    ('Service', 'The light source is not user-replaceable. <a href="contact.html">Contact us</a> and we’ll service it.'),
]))
page('faq.html', 'FAQ', 'help', header('(01) — Help', 'FAQ') + rows('(02) — Questions', [
    ('What does the lamp do?', 'It turns one source of energy into two kinds of light: a glow you see and a warmth you feel. See the <a href="lamp.html">Hailo Lamp</a>.'),
    ('Does the lamp get warm?', 'Yes. H mode (heat) is light you can’t see, and half of what the lamp is for. See the <a href="care.html">care guide</a>.'),
    ('Can I see one in person?', 'Yes, at the <a href="showroom.html">showroom</a>, by appointment.'),
    ('Do you ship internationally?', 'To most countries. See <a href="shipping.html">shipping</a>.'),
    ('Can I return a lamp?', 'Yes, unused and within the return window. See <a href="returns.html">returns</a>.'),
]))
page('privacy.html', 'Privacy', 'legal', header('(01) — Legal · Draft', 'PRIVACY') + rows('(02) — Policy', [
    ('What we collect', 'What you give us at checkout or in a message: name, email, address, order details.'),
    ('Why', 'To deliver your lamp, answer you, and keep the records the law requires.'),
    ('Sharing', 'Only with the services that process payment and delivery. We don’t sell your data.'),
    ('Your rights', 'Ask to see, correct or delete your data through the <a href="contact.html">contact page</a>.'),
]))
page('terms.html', 'Terms', 'legal', header('(01) — Legal · Draft', 'TERMS') + rows('(02) — Terms', [
    ('Orders', 'An order is confirmed once payment goes through and you receive a confirmation email.'),
    ('Prices', 'Prices are shown at checkout, including tax where it applies.'),
    ('Warranty', 'Each lamp carries a 2-year warranty against defects in materials and workmanship.'),
    ('Contact', 'Questions about these terms go through the <a href="contact.html">contact page</a>.'),
]))

# ---- Bag, favourites, search, account (filled by js/store.js) -------------
def items_page(name, title, kind, empty, extra=''):
    page(name, title, kind, header('(01) — ' + title, title.upper()) + f'''
    <section class="grid items-row">
      <p class="caption about-index">(02) — Items</p>
      <div class="items-wrap">
        <ul class="items" data-list="{kind}"></ul>
        <div class="items-empty" data-empty hidden>
          <p class="body">{empty}</p>
          <div class="pdp-actions"><a class="btn" href="index.html#lamps">See the lamp {ARROW}</a></div>
        </div>
{extra}      </div>
    </section>''')

items_page('bag.html', 'Bag', 'bag', 'Your bag is empty.', f'''        <div class="items-total" data-total hidden>
          <p class="caption"><span class="label">Total</span> <span data-sum>₩0</span></p>
          <button class="btn" type="button" data-mvp-click="Checkout is coming soon.">Checkout {ARROW}</button>
          <p class="caption form-note" data-note hidden></p>
        </div>
''')
items_page('favourites.html', 'Favourites', 'fav', 'Nothing saved yet. Tap Favourite on a lamp to keep it here.')

page('search.html', 'Search', 'search', header('(01) — Search', 'SEARCH') + '''
    <section class="grid form-row">
      <p class="caption about-index">(02) — Find</p>
      <div class="form">
        <label class="field"><span class="label">Search Hailo</span><input type="search" data-search placeholder="Lamp, shipping, showroom…"></label>
        <ul class="search-results" data-results></ul>
      </div>
    </section>''')

page('account.html', 'Account', 'account', header('(01) — Account', 'SIGN IN') + '''
    <section class="grid form-row">
      <p class="caption about-index">(02) — Account</p>
      <form class="form" data-mvp>
        <label class="field"><span class="label">Email</span><input name="email" type="email" autocomplete="email" required></label>
        <label class="field"><span class="label">Password</span><input name="password" type="password" autocomplete="current-password" required></label>
        <div class="pdp-actions">
          <button class="btn" type="submit">Sign in ''' + ARROW + '''</button>
          <button class="btn btn--outline" type="button" data-mvp-click="Accounts are coming soon.">Create account</button>
        </div>
        <p class="caption form-note" data-note hidden>Accounts are coming soon.</p>
      </form>
    </section>''')

print('built')
