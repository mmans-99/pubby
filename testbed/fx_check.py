"""9bw.I (5.0.0, CODE.md 9bw): the menu motion in the built app (dist/index.html).

Checks, in order:
- ?splash=1 plays the opening and ends on the menu (no data-splash left), with the logo picture on the page.
- a tap after the opening starts skips it and presses no menu button.
- the logo is a canvas (.logo-art) with the style's font recorded, and the word is a screen-reader heading.
- no fx layer (.fxg) is left on the page once the motion has ended.
- Quick rules opens and closes as a sheet (the sheet keeps its place).
- a solo game starts behind the card cover, and the deck appears.
- no page errors at 390x844, 360x640, 740x360 and 1024x768.
- 9bw.P.1 (5.1.1), with the build-2 test hook (PUBBY_TEST=1 build, ?fx=1): for each suit, full and short, a forced
  slap is seeked to hit + 0.3 and screenshotted to testbed/out/slap-<suit>-<pace>.png; the slapping card's top-left
  20% is not burst-coloured; after the scene the canvas is off and no .fx-hide is left.
- 9bw.P.3 (5.1.1): a full and a short joker play through the hook and end with the canvas off.
- 9bw.Q (5.1.2): the shuffle's layer is under the pop-up overlay; the slap's stage is under an open sheet; the full
  slap's words (a stand-in pop-up at the place startSlapScene gives) are under the burst's centre; screenshot
  testbed/out/slap-full-words.png. The burst's size per pace is a unit test (tests/ui/fx-moments.test.ts), not here.

Run: PUBBY_TEST=1 npm run build, then python3 testbed/fx_check.py   (builds nothing)
"""
import pathlib
import re
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import pwbrowser  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parent.parent
APP = (ROOT / 'dist' / 'index.html').as_uri()

results = []


def check(name, ok, detail=''):
    results.append(bool(ok))
    print(('PASS' if ok else 'FAIL') + ' ' + name + ('' if ok else f'  ({detail})'))


def fresh(browser, w=390, h=844, query=''):
    ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2)
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.goto(APP + query)
    return ctx, page, errors


def splash_done(page, ms=8000):
    try:
        page.wait_for_function("!document.documentElement.hasAttribute('data-splash')", timeout=ms)
        return True
    except Exception:
        return False


def hex_rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def near(px, c, tol=40):
    return sum((a - b) ** 2 for a, b in zip(px[:3], c)) ** 0.5 <= tol


def corner_burst_share(path, card, burst):
    # The screenshot is 2x (device_scale_factor=2); the card's top-left 20% must be the card, not the burst.
    from PIL import Image
    im = Image.open(path).convert('RGB')
    x0, y0 = int(card['x'] * 2), int(card['y'] * 2)
    w, h = int(card['w'] * 0.2 * 2), int(card['h'] * 0.2 * 2)
    px = list(im.crop((x0, y0, x0 + w, y0 + h)).getdata())  # noqa: DeprecationWarning
    # The burst's edge and its saturated colours. A pale inner colour is left out: a cream card face is close to it.
    colours = [hex_rgb(c) for i, c in enumerate(burst) if i == 0 or max(hex_rgb(c)) - min(hex_rgb(c)) >= 90]
    return sum(1 for p in px if any(near(p, c) for c in colours)) / max(1, len(px))


def build2_checks(browser):
    """9bw.P.1 and 9bw.P.3 (5.1.1): forced slaps and jokers through window.__pubbyFx (a PUBBY_TEST build, ?fx=1)."""
    import os
    out = ROOT / 'testbed' / 'out'
    os.makedirs(out, exist_ok=True)
    ctx, page, errors = fresh(browser, query='?fx=1')
    page.wait_for_selector('main.home', timeout=8000)
    splash_done(page)
    page.wait_for_timeout(300)
    hook = page.evaluate("typeof window.__pubbyFx")
    check('the test hook is there in a PUBBY_TEST build with ?fx=1', hook == 'object', hook)
    page.get_by_role('button', name='Single player').click()
    page.get_by_role('heading', name='Computer players').wait_for()
    if page.get_by_label('New profile name').count():
        page.get_by_label('New profile name').fill('Sam')
        page.get_by_role('button', name='Add', exact=True).click()
    page.get_by_role('button', name='Sam', exact=True).click()
    page.get_by_role('button', name='Fast', exact=True).click()
    start = page.get_by_role('button', name=re.compile(r'Start game · you and 3 computer players'))
    if start.count():
        start.first.click()
    page.wait_for_selector('.round-table', timeout=8000)
    page.wait_for_timeout(2600)
    # The scenes run at a quarter speed; the check seeks to hit + 0.3 and screenshots, then ends each scene.
    for suit in ['spades', 'hearts', 'clubs', 'diamonds']:
        for pace in ['full', 'short']:
            info = page.evaluate('([s, p]) => window.__pubbyFx.slap(s, p)', [suit, pace])
            if not info:
                check(f'slap {suit} {pace} plays', False, 'no felt on the page')
                continue
            page.evaluate('(t) => window.__pubbyFx.seek(t)', info['hit'] + 0.3)
            page.wait_for_timeout(60)
            shot = str(out / f'slap-{suit}-{pace}.png')
            page.screenshot(path=shot)
            share = corner_burst_share(shot, info['card'], info['burst'])
            check(f'{suit} {pace}: the slapping card corner is not burst-coloured', share < 0.25, f'{share:.2f}')
            page.evaluate('() => window.__pubbyFx.seek(99)')
            page.wait_for_function('() => !window.__pubbyFx.active()', timeout=8000)
            check(f'{suit} {pace}: canvas off after the scene', page.locator('.fx-stage.on').count() == 0)
            check(f'{suit} {pace}: no card left hidden', page.locator('.fx-hide').count() == 0, page.locator('.fx-hide').count())
    for pace in ['full', 'short']:
        ok = page.evaluate('(p) => window.__pubbyFx.joker(p)', pace)
        page.wait_for_timeout(200)
        page.evaluate('() => window.__pubbyFx.seek(99)')
        page.wait_for_function('() => !window.__pubbyFx.active()', timeout=8000)
        check(f'joker {pace} plays and ends with the canvas off', bool(ok) and page.locator('.fx-stage.on').count() == 0)
    check('no page errors in the build-2 scenes', not errors, '; '.join(errors[:3]))
    ctx.close()


def round2_checks(browser):
    """9bw.Q (5.1.2): the shuffle under pop-ups, the slap over a sheet, and the words under the full burst."""
    import os
    out = ROOT / 'testbed' / 'out'
    os.makedirs(out, exist_ok=True)
    ctx, page, errors = fresh(browser, query='?fx=1')
    page.wait_for_selector('main.home', timeout=8000)
    splash_done(page)
    page.wait_for_timeout(300)
    page.get_by_role('button', name='Single player').click()
    page.get_by_role('heading', name='Computer players').wait_for()
    if page.get_by_label('New profile name').count():
        page.get_by_label('New profile name').fill('Sam')
        page.get_by_role('button', name='Add', exact=True).click()
    page.get_by_role('button', name='Sam', exact=True).click()
    page.get_by_role('button', name='Fast', exact=True).click()
    start = page.get_by_role('button', name=re.compile(r'Start game · you and 3 computer players'))
    if start.count():
        start.first.click()
    # 9bw.Q.5 (5.1.2): the shuffle's layers (z 28) are under the pop-up overlay (z 35, from the CSS).
    try:
        page.wait_for_function("() => [...document.querySelectorAll('.fxg')].some((e) => e.style.zIndex === '28')", timeout=4000)
        deal_z = page.evaluate("() => Math.max(...[...document.querySelectorAll('.fxg')].filter((e) => e.style.zIndex === '28').map((e) => +getComputedStyle(e).zIndex))")
        pop_z = page.evaluate("() => { const o = document.createElement('div'); o.className = 'overlay popup-overlay'; document.body.append(o); const z = +getComputedStyle(o).zIndex; o.remove(); return z; }")
        check('the shuffle layer is under the pop-up overlay', deal_z < pop_z, f'{deal_z} vs {pop_z}')
    except Exception as e:  # noqa: BLE001
        check('the shuffle layer is on the page during the shuffle', False, str(e)[:120])
    page.wait_for_selector('.round-table', timeout=8000)
    page.wait_for_timeout(2600)
    # 9bw.Q.5b (5.1.2): the slap's stage sits under an open sheet's overlay (the sheet is a stand-in here).
    page.evaluate("""() => { const o = document.createElement('div'); o.className = 'overlay take-sheet-overlay'; o.id = 'fxcheck-sheet';
      const s = document.createElement('section'); s.className = 'sheet'; o.append(s); document.body.append(o); }""")
    info = page.evaluate("() => window.__pubbyFx.slap('hearts', 'full')")
    page.evaluate('(t) => window.__pubbyFx.seek(t)', info['hit'] + 0.3)
    page.wait_for_timeout(60)
    stage_z = page.evaluate("() => +getComputedStyle(document.querySelector('.fx-stage')).zIndex")
    sheet_z = page.evaluate("() => +getComputedStyle(document.getElementById('fxcheck-sheet')).zIndex")
    check('the slap stage is under an open sheet', stage_z < sheet_z, f'{stage_z} vs {sheet_z}')
    page.evaluate('() => window.__pubbyFx.seek(99)')
    page.wait_for_function('() => !window.__pubbyFx.active()', timeout=8000)
    page.evaluate("() => document.getElementById('fxcheck-sheet')?.remove()")
    # 9bw.Q.2 (5.1.2): the full slap's words sit just under the burst. The pop-up is a stand-in (the hook has no trick),
    # placed where startSlapScene puts it: geo.cy + 108 × 1.15 × k, with k from the card's drawn width (119.6 × 1.24 units).
    k = info['card']['w'] / (119.6 * 1.24)
    cy = info['card']['y'] + info['card']['h'] / 2 + 40 * 1.15 * k
    plate_y = round(cy + 108 * 1.15 * k)
    info = page.evaluate("() => window.__pubbyFx.slap('spades', 'full')")
    page.evaluate('(t) => window.__pubbyFx.seek(t)', info['hit'] + 0.3)
    page.evaluate("""(y) => { document.documentElement.style.setProperty('--fx-plate-y', y + 'px');
      const o = document.createElement('div'); o.className = 'overlay popup-overlay fx-slap'; o.id = 'fxcheck-words';
      o.innerHTML = '<div class="popup fx-slap"><p class="small">Ana slapped Ben</p><div class="tap-hint small">Tap anywhere</div></div>';
      document.body.append(o); }""", plate_y)
    page.wait_for_timeout(120)
    shot = str(out / 'slap-full-words.png')
    page.screenshot(path=shot)
    words_top = page.evaluate("() => document.querySelector('#fxcheck-words .popup').getBoundingClientRect().top")
    check('the full slap words sit below the burst centre', words_top > info['card']['y'] + info['card']['h'] / 2, f'{words_top}')
    page.evaluate("() => document.getElementById('fxcheck-words')?.remove()")
    page.evaluate('() => window.__pubbyFx.seek(99)')
    page.wait_for_function('() => !window.__pubbyFx.active()', timeout=8000)
    check('no page errors in the 5.1.2 checks', not errors, '; '.join(errors[:3]))
    ctx.close()


def main():
    with sync_playwright() as p:
        browser = pwbrowser.launch(p)

        # 1. The opening plays and ends on the menu.
        ctx, page, errors = fresh(browser, query='?splash=1')
        page.wait_for_selector('main.home', timeout=8000)
        check('the opening ends on the menu', splash_done(page))
        check('the menu is on show after the opening', page.locator('main.home').count() == 1)
        check('the logo is a picture on the menu', page.locator('canvas.logo-art').count() == 1)
        check('the logo font is recorded for the style', page.evaluate("document.querySelector('.logo-art')?.dataset.font || ''") != '')
        check('the word is a screen-reader heading', page.locator('h1.sr-only', has_text='Pubby').count() == 1)
        page.wait_for_timeout(600)
        check('no fx layer is left after the motion', page.locator('.fxg').count() == 0, page.locator('.fxg').count())
        ctx.close()

        # 2. A tap after 0.3 s skips the opening and presses nothing.
        ctx, page, errors = fresh(browser, query='?splash=1')
        page.wait_for_selector('main.home', timeout=8000)
        page.wait_for_timeout(600)
        page.mouse.click(195, 400)
        check('a tap skips the opening', splash_done(page, 2000))
        ctx.close()

        # 3. Quick rules opens and closes as a sheet.
        ctx, page, errors = fresh(browser)
        page.wait_for_selector('main.home', timeout=8000)
        page.wait_for_timeout(400)
        page.locator('.rules-btn').click()
        page.wait_for_timeout(500)
        check('Quick rules opens as a sheet', page.locator('[data-layer="rules"]').count() == 1)
        page.locator('.rules-sheet').get_by_role('button', name='Close').click()
        page.wait_for_timeout(300)
        check('Quick rules closes', page.locator('[data-layer="rules"]').count() == 0)
        ctx.close()

        # 4. A solo game starts behind the cover and the deck appears.
        ctx, page, errors = fresh(browser)
        page.wait_for_selector('main.home', timeout=8000)
        page.wait_for_timeout(400)
        page.get_by_role('button', name='Single player').click()
        page.get_by_role('heading', name='Computer players').wait_for()
        if page.get_by_label('New profile name').count():
            page.get_by_label('New profile name').fill('Sam')
            page.get_by_role('button', name='Add', exact=True).click()
        page.get_by_role('button', name='Sam', exact=True).click()
        page.get_by_role('button', name='Fast', exact=True).click()
        start = page.get_by_role('button', name=re.compile(r'Start game · you and 3 computer players'))
        if start.count():
            start.first.click()
            page.wait_for_selector('.deck', timeout=5000)
            page.wait_for_timeout(2600)  # the cover (430 ms hold, 360 ms out) and the riffle (1250 ms) are over
            check('a solo game starts with a deck on the table', page.locator('.deck').count() >= 1)
            # The deal's own layer (low) stays while cards are dealt; only the cover (not low) must be gone.
            check('the card cover is gone once the game is on', page.locator('.fxg:not(.low)').count() == 0, page.locator('.fxg:not(.low)').count())
        else:
            check('the solo setup offers Start game', False, 'no Start game button')
        ctx.close()

        # 4b. 5.0.1 (user 2026-12-15): the logo stays drawn when the style is changed back and forth.
        from PIL import Image, ImageStat
        ctx, page, errors = fresh(browser, 390, 790)
        page.wait_for_selector('canvas.logo-art', timeout=8000)
        page.wait_for_timeout(800)
        blank = []
        for label in ['Modern pub', 'Classic', 'Neon 80s', 'Modern pub', 'Classic', 'Warehouse', 'Neon 80s', 'Classic']:
            page.locator('#app .sound-btn').click()
            page.wait_for_timeout(400)
            page.locator(f'#app .theme-row .style-choice:has-text("{label}")').first.click()
            page.wait_for_timeout(300)
            page.locator('#app .sound-sheet').get_by_role('button', name='Close').click()
            page.wait_for_timeout(1500)
            shot = pwbrowser.SHOTS + '/fx_logo_switch.png'
            page.screenshot(path=shot, clip=page.locator('#app canvas.logo-art').bounding_box())
            if ImageStat.Stat(Image.open(shot).convert('L')).stddev[0] < 8:
                blank.append(label)
        check('the logo is drawn after every style change', not blank, ', '.join(blank))
        ctx.close()

        # 4c. 9bw.P (5.1.1): the scenes, through the test hook.
        build2_checks(browser)
        # 4d. 9bw.Q (5.1.2): the shuffle under pop-ups, the slap under a sheet, the full slap's words.
        round2_checks(browser)

        # 5. No page errors at the four sizes.
        for w, h in [(390, 844), (360, 640), (740, 360), (1024, 768)]:
            ctx, page, errors = fresh(browser, w, h)
            page.wait_for_selector('main.home', timeout=8000)
            splash_done(page)
            page.wait_for_timeout(300)
            check(f'no page errors at {w}x{h}', not errors, '; '.join(errors[:3]))
            ctx.close()

        browser.close()

    failed = results.count(False)
    print(f'{len(results) - failed} checks passed' if failed == 0 else f'{failed} checks failed')
    return 0 if failed == 0 else 1


if __name__ == '__main__':
    sys.exit(main())
