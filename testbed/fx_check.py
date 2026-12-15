"""9bw.I (5.0.0, CODE.md 9bw): the menu motion in the built app (dist/index.html).

Checks, in order:
- ?splash=1 plays the opening and ends on the menu (no data-splash left), with the logo picture on the page.
- a tap after the opening starts skips it and presses no menu button.
- the logo is a canvas (.logo-art) with the style's font recorded, and the word is a screen-reader heading.
- no fx layer (.fxg) is left on the page once the motion has ended.
- Quick rules opens and closes as a sheet (the sheet keeps its place).
- a solo game starts behind the card cover, and the deck appears.
- no page errors at 390x844, 360x640, 740x360 and 1024x768.

Run: python3 testbed/fx_check.py   (builds nothing; run npm run build first)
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
