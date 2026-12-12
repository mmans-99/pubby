"""9bs.F.1 (4.4.0): the picture cards, in the built app (dist/index.html).

Checks:
- dist/cards has all 324 pictures (6 styles x 54: 52 cards, joker, back), each a 400 x 560 WebP (read from the file header);
- for each of the six styles, a game on a phone-size page shows an img.card-img for every card in the hand, each one
  loaded at 400 px wide and under cards/<style>/; the deck's card back shows cards/<style>/back.webp;
- a picture that can't load (its file is blocked) shows the card's short label as plain text (.card.card-text), never
  the drawn design.

The app is served over http from dist/ by this script (routes), so the pictures load the way they do on GitHub Pages.

Usage: npm run build && python3 testbed/card_check.py
"""
import mimetypes
import pathlib
import re
import struct
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from pwbrowser import launch  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST = ROOT / 'dist'
ORIGIN = 'http://pubby.test'
STYLES = ['classic', 'pub', 'modern', 'deco', 'neon', 'warehouse']
SUITS = ['spades', 'hearts', 'clubs', 'diamonds']
NAMES = [f'{s}-{r}' for s in SUITS for r in range(2, 15)] + ['joker', 'back']
results = []
blocked = {'on': False}


def check(ok, what):
    results.append(bool(ok))
    print(('PASS ' if ok else 'FAIL ') + what)


def webp_size(path):
    """Width and height of a WebP file, read from its header (VP8X, VP8 or VP8L)."""
    data = path.read_bytes()
    if data[:4] != b'RIFF' or data[8:12] != b'WEBP':
        return None
    chunk = data[12:16]
    if chunk == b'VP8X':
        w = int.from_bytes(data[24:27], 'little') + 1
        h = int.from_bytes(data[27:30], 'little') + 1
        return w, h
    if chunk == b'VP8 ':
        w, h = struct.unpack('<HH', data[26:30])
        return w & 0x3FFF, h & 0x3FFF
    if chunk == b'VP8L':
        bits = int.from_bytes(data[21:25], 'little')
        return (bits & 0x3FFF) + 1, ((bits >> 14) & 0x3FFF) + 1
    return None


def serve(route):
    url = route.request.url
    if not url.startswith(ORIGIN):
        return route.abort()
    if blocked['on'] and '/cards/' in url:
        return route.abort()
    rel = url[len(ORIGIN):].split('?')[0].lstrip('/') or 'index.html'
    path = DIST / rel
    if not path.is_file():
        return route.fulfill(status=404, body='not found')
    ctype = mimetypes.guess_type(str(path))[0] or 'application/octet-stream'
    return route.fulfill(path=str(path), content_type=ctype)


def check_files():
    cards = DIST / 'cards'
    check(cards.is_dir(), 'dist/cards exists (build.mjs copies src/pwa/cards)')
    expected = [cards / s / f'{n}.webp' for s in STYLES for n in NAMES]
    missing = [str(p.relative_to(DIST)) for p in expected if not p.is_file()]
    check(len(expected) == 324 and not missing, f'all 324 pictures are in dist/cards (missing: {missing[:5]})')
    wrong = []
    for p in expected:
        if p.is_file() and webp_size(p) != (400, 560):
            wrong.append(f'{p.relative_to(DIST)}={webp_size(p)}')
    check(not wrong, f'each picture is 400 x 560 WebP (wrong: {wrong[:5]})')


def start_game(page):
    # The first tap on the home screen can land while the screen is still settling: tap again if setup does not show.
    for _ in range(3):
        page.get_by_role('button', name='Play against the computer').click()
        try:
            page.get_by_role('heading', name='Computer players').wait_for(timeout=8000)
            break
        except Exception:
            continue
    page.get_by_role('heading', name='Computer players').wait_for()
    if page.get_by_label('New profile name').count() and page.get_by_role('button', name='Sam', exact=True).count() == 0:
        page.get_by_label('New profile name').fill('Sam')
        page.get_by_role('button', name='Add', exact=True).click()
    page.get_by_role('button', name='Sam', exact=True).wait_for()
    page.get_by_role('button', name='Sam', exact=True).click()
    page.get_by_role('button', name='Fast', exact=True).click()
    page.get_by_role('button', name=re.compile(r'Start game · you and 3 computer players')).click()
    page.wait_for_selector('.round-table')
    # The deal (as tablet_check.py does it): Auto, a tap on the seat that gets the first card, then Deal all.
    page.wait_for_selector('.deal-bar button')
    auto = page.locator('.deal-bar button', has_text='Auto')
    if auto.count():
        auto.first.click()
    page.wait_for_timeout(1000)
    page.evaluate("() => { const b = document.querySelector('.round-table button[data-seat]'); if (b) b.click(); }")
    for _ in range(120):
        if page.locator('.hand .card').count():
            break
        deal_all = page.locator('.deal-bar button', has_text='Deal all')
        if deal_all.count():
            deal_all.first.click()
        page.wait_for_timeout(500)
    page.wait_for_selector('.hand .card', timeout=10000)


def pictures_loaded(page):
    page.wait_for_function(
        "() => { const imgs = [...document.querySelectorAll('.hand img.card-img')]; return imgs.length > 0 && imgs.every((i) => i.complete); }",
        timeout=15000,
    )


def check_style(page, style, label):
    # A fresh phone for each style: no saved game or profile from the one before.
    page.evaluate(f"localStorage.clear(); localStorage.setItem('pubby.theme.v1', '{style}')")
    page.reload()
    page.wait_for_selector('h1:has-text("Pubby")')
    page.wait_for_timeout(1000)  # the home screen settles after a reload before a tap
    start_game(page)
    pictures_loaded(page)
    info = page.evaluate("""() => [...document.querySelectorAll('.hand .card')].map((c) => {
        const img = c.querySelector('img.card-img');
        return { label: c.getAttribute('aria-label'), img: !!img, w: img ? img.naturalWidth : 0, src: img ? img.getAttribute('src') : '', text: c.classList.contains('card-text') };
    })""")
    n = len(info)
    good = [i for i in info if i['img'] and i['w'] == 400 and f'cards/{style}/' in i['src']]
    check(n > 0 and len(good) == n, f'{label}: every hand card shows its picture at 400 px under cards/{style}/ ({len(good)} of {n})')
    # The back shows on the deck while dealing, and on the other players' hands (edge fans) during play.
    back = page.evaluate("() => { const b = document.querySelector('.card-back, .edge-back'); return b ? getComputedStyle(b).backgroundImage : ''; }")
    check(f'cards/{style}/back.webp' in back, f'{label}: the card back shows cards/{style}/back.webp')
    print(f'      {label}: {[i["label"] for i in info][:6]} ...')


def check_blocked(page):
    blocked['on'] = True
    page.evaluate("localStorage.clear(); localStorage.setItem('pubby.theme.v1', 'classic')")
    page.reload()
    page.wait_for_selector('h1:has-text("Pubby")')
    page.wait_for_timeout(1000)  # the home screen settles after a reload before a tap
    start_game(page)
    page.wait_for_function("() => document.querySelectorAll('.hand .card.card-text').length > 0", timeout=15000)
    texts = page.evaluate("() => [...document.querySelectorAll('.hand .card.card-text')].map((c) => c.textContent)")
    shown = page.evaluate("() => document.querySelectorAll('.hand img.card-img').length")
    pattern = re.compile(r'^(Joker|([2-9]|10|[JQKA])[♠♥♣♦]︎)$')
    check(shown == 0 and all(pattern.match(t) for t in texts), f'a blocked picture shows its short label as text: {ascii(texts[:4])}')
    check(page.locator('.hand .card.card-text').count() > 0 and not page.evaluate("() => !!document.querySelector('.hand .card.card-text img')"), 'the text card has no picture left in it')
    blocked['on'] = False


def main():
    check_files()
    with sync_playwright() as p:
        browser = launch(p, args=['--autoplay-policy=user-gesture-required'])
        ctx = browser.new_context(viewport={'width': 390, 'height': 800}, has_touch=True)
        ctx.route(f'{ORIGIN}/**', serve)
        page = ctx.new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(f'{ORIGIN}/index.html')
        page.wait_for_selector('h1:has-text("Pubby")')
        labels = {'classic': 'Classic', 'pub': 'Modern pub', 'modern': 'Clean modern', 'deco': 'Speakeasy', 'neon': 'Neon 80s', 'warehouse': 'Warehouse'}
        for style in STYLES:
            check_style(page, style, labels[style])
        check_blocked(page)
        check(not errors, 'no page errors: ' + '; '.join(errors[:3]))
        browser.close()
    failed = results.count(False)
    print(f'{len(results) - failed} checks passed, {failed} failed')
    return 1 if failed else 0


if __name__ == '__main__':
    raise SystemExit(main())
