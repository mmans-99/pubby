"""9br.G.2 (4.3.0): which theme music file the page asks for, in the built app (dist/index.html).

The app is served over http from dist/ by the script (routes), so the music files load the way they do on
GitHub Pages. With music on:
- the home screen asks for music/<set>/menu.mp3 (Classic: fireside);
- Table style Warehouse (Match on) asks for music/techno/...;
- Settings › Music "Fireside Piano" while on Warehouse asks for music/fireside/...;
- window.pubbySound.set() reports the set that plays;
- the page asks for no other music file (the background download is a service worker job, not here);
- no page errors;
- 9br.I.5: while a music file is held (not yet fetched), window.pubbySound.track() is null (no code-made
  track starts), and once the file arrives the track plays.

Usage: npm run build && python3 testbed/music_play_check.py
"""
import mimetypes
import pathlib
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from pwbrowser import launch  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST = ROOT / 'dist'
ORIGIN = 'http://pubby.test'
results = []


def check(ok, what):
    results.append(bool(ok))
    print(('PASS ' if ok else 'FAIL ') + what)


held = []
hold = {'on': False}


def serve(route):
    url = route.request.url
    if not url.startswith(ORIGIN):
        return route.abort()
    if hold['on'] and '/music/' in url:
        held.append(route)
        return None
    rel = url[len(ORIGIN):].split('?')[0].lstrip('/') or 'index.html'
    path = DIST / rel
    if not path.is_file():
        return route.fulfill(status=404, body='not found')
    ctype = mimetypes.guess_type(str(path))[0] or 'application/octet-stream'
    return route.fulfill(path=str(path), content_type=ctype)


def music_asked(asked):
    return sorted({u.split('/music/')[1] for u in asked if '/music/' in u})


SOUND_ON = "try { localStorage.setItem('pubby.sound.v2', JSON.stringify({ musicOn: true, musicVol: 40, sfxOn: true, sfxVol: 60 })); } catch (e) {}"


def opening_checks(p, policy, tap):
    """9bw.U item 1 (5.2.0 fix): the menu's music starts just after the opening, without a tap when the browser allows
    it (no-user-gesture-required), and on the first tap anywhere when it does not. Never during the opening."""
    browser = launch(p, args=[f'--autoplay-policy={policy}'])
    ctx = browser.new_context(viewport={'width': 390, 'height': 800}, has_touch=True)
    ctx.route(f'{ORIGIN}/**', serve)
    ctx.add_init_script(SOUND_ON)
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    hold['on'] = False
    page.goto(f'{ORIGIN}/index.html?splash=1')
    page.wait_for_selector('main.home', timeout=8000)
    page.wait_for_timeout(300)
    during = page.evaluate("document.documentElement.hasAttribute('data-splash') && window.pubbySound.track() === null")
    check(during, f'{policy}: the opening is on and no track plays during it')
    page.wait_for_function("!document.documentElement.hasAttribute('data-splash')", timeout=10000)
    if not tap:
        try:
            page.wait_for_function("window.pubbySound.track() === 'menu'", timeout=2000)
            ok = True
        except Exception:  # noqa: BLE001
            ok = False
        check(ok, f'{policy}: the menu track plays within 2 s of the opening, with no tap')
    else:
        page.wait_for_timeout(800)
        # Playwright's Chromium reports a user activation before any tap (navigator.userActivation), so it does not
        # block the sound here: the "no track before the tap" half can only be seen where the browser blocks it.
        if page.evaluate('navigator.userActivation.hasBeenActive'):
            print(f'  not reached in this run: {policy}: the browser already has a user activation at load, so no block to see')
        else:
            check(page.evaluate('window.pubbySound.track()') is None, f'{policy}: no track before the first tap')
        pt = page.evaluate("() => { for (let y = 120; y < 780; y += 20) for (const x of [12, 378]) { const e = document.elementFromPoint(x, y); if (e && !e.closest('button,a,input,label,canvas')) return [x, y]; } return null; }")
        if pt:
            page.mouse.click(pt[0], pt[1])
        try:
            page.wait_for_function("window.pubbySound.track() === 'menu'", timeout=1000)
            ok = True
        except Exception:  # noqa: BLE001
            ok = False
        check(ok, f'{policy}: the first tap anywhere starts the menu track within 1 s')
    check(not errors, f'{policy}: no page errors: ' + '; '.join(errors[:3]))
    browser.close()


def main():
    with sync_playwright() as p:
        opening_checks(p, 'no-user-gesture-required', tap=False)
        opening_checks(p, 'user-gesture-required', tap=True)
    with sync_playwright() as p:
        browser = launch(p, args=['--autoplay-policy=user-gesture-required'])
        ctx = browser.new_context(viewport={'width': 390, 'height': 800}, has_touch=True)
        ctx.route(f'{ORIGIN}/**', serve)
        page = ctx.new_page()
        errors = []
        asked = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('request', lambda r: asked.append(r.url) if '/music/' in r.url else None)
        page.goto(f'{ORIGIN}/index.html')
        page.wait_for_selector('h1:has-text("Pubby")')

        # Turn the music on (Settings › Music switch, the first toggle). The first tap unlocks the sound.
        # The music files are held back here, so the check sees the page before any file has arrived.
        hold['on'] = True
        page.locator('#app .sound-btn').click()
        page.get_by_role('dialog', name='Settings').locator('label.toggle').first.click()
        page.wait_for_timeout(1500)
        check(any('/music/fireside/menu.mp3' in u for u in asked), 'Classic, music on: asks for music/fireside/menu.mp3')
        check(page.evaluate('window.pubbySound.track()') is None, '9br.I: no track plays while the file is held (no old piano)')
        hold['on'] = False
        for route in held:
            serve(route)
        held.clear()
        page.wait_for_timeout(1500)
        check(page.evaluate('window.pubbySound.track()') == 'menu', '9br.I: the menu track plays once the file arrives')
        check(page.evaluate('window.pubbySound.set()') == 'fireside', 'Classic: the set is Fireside Piano')

        # Table style Warehouse (Match on): techno.
        page.locator('.theme-row .style-choice:has-text("Warehouse")').click()
        page.wait_for_timeout(1200)
        check(page.evaluate('window.pubbySound.set()') == 'techno', 'Warehouse: the set is Techno')
        check(any('/music/techno/' in u for u in asked), 'Warehouse (Match on): asks for music/techno/...')

        # Settings › Music: Fireside Piano while on Warehouse.
        page.locator('.music-row .seg-btn:has-text("Fireside Piano")').click()
        page.wait_for_timeout(1200)
        check(page.evaluate('window.pubbySound.set()') == 'fireside', 'Fireside Piano picked on Warehouse: the set is Fireside')
        check(any('/music/fireside/' in u for u in asked), 'Fireside Piano picked on Warehouse: asks for music/fireside/...')
        check(page.locator('.music-row .seg-btn.on:has-text("Fireside Piano")').count() == 1, 'the Music choice shows Fireside Piano as chosen')

        # Back to Match: Warehouse's set again.
        page.locator('.music-row .seg-btn:has-text("Match table style")').click()
        page.wait_for_timeout(800)
        check(page.evaluate('window.pubbySound.set()') == 'techno', 'Match table style again: Techno on Warehouse')

        # Only the files it is about to play: nothing from the other sets.
        seen = music_asked(asked)
        check(all(s.split('/')[0] in ('fireside', 'techno') for s in seen), f'asked only for the sets in use: {seen}')
        check(not errors, 'no page errors: ' + '; '.join(errors[:3]))
        browser.close()

    failed = results.count(False)
    print(f'{len(results) - failed} checks passed, {failed} failed')
    return 1 if failed else 0


if __name__ == '__main__':
    raise SystemExit(main())
