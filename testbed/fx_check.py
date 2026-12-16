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
- 9bw.Q (5.1.2): the shuffle's layer is under the pop-up overlay; the full slap's words (a stand-in pop-up at the place
  startSlapScene gives) are under the burst's centre; screenshot testbed/out/slap-full-words.png. The burst's size per
  pace is a unit test (tests/ui/fx-moments.test.ts), not here.
- 9bw.X (5.2.2): a slap over a real open sheet (the Last trick sheet) leaves the sheet's area unchanged; last place in
  six styles and three names is screenshotted at 390x844 and 740x360 (testbed/out/last-*.png).

Run: PUBBY_TEST=1 npm run build, then python3 testbed/fx_check.py   (builds nothing)
"""
import os
import pathlib
import re
import sys
import time

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import pwbrowser  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parent.parent
APP = os.environ.get('PUBBY_URL') or (ROOT / 'dist' / 'index.html').as_uri()  # PUBBY_URL: serve dist over http (same origin, as on the web)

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
    # 9bw.X item 1 (5.2.2): the slap over a real open sheet is in sheet_over_slap_check (its own game).
    info = page.evaluate("() => window.__pubbyFx.slap('hearts', 'full')")
    page.evaluate('(t) => window.__pubbyFx.seek(t)', info['hit'] + 0.3)
    page.evaluate('() => window.__pubbyFx.seek(99)')
    page.wait_for_function('() => !window.__pubbyFx.active()', timeout=8000)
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


def big_checks(browser):
    """9bw.S item 9 (5.2.0): the Ultimate Round intro, the winner and last place, through the test hook (?fx=1)."""
    out = pathlib.Path(ROOT) / 'testbed' / 'out'
    out.mkdir(exist_ok=True)

    def open_home(w, h):
        ctx, page, errors = fresh(browser, w, h, '?fx=1')
        page.wait_for_selector('main.home', timeout=8000)
        splash_done(page)
        page.wait_for_timeout(300)
        return ctx, page, errors

    # Each scene at a moment when everything is on screen, at a phone and a landscape size; then it is gone.
    plan = {
        'ult': ("window.__pubbyFx.ult()", 2.0, 3.1),
        'win': ("window.__pubbyFx.win(['Asha'], false)", 3.1, 4.2),
        'last': ("window.__pubbyFx.last('Amy')", 1.4, 1.75),
    }
    for name, (js, at, length) in plan.items():
        for w, h in [(390, 844), (740, 360)]:
            ctx, page, errors = open_home(w, h)
            page.evaluate(js)
            page.wait_for_timeout(int(at * 1000))
            check(f'{name}: the scene is on the stage at {w}x{h}', page.evaluate('window.__pubbyFx.active()'))
            page.screenshot(path=str(out / f'big-{name}-{w}.png'))
            page.wait_for_timeout(int((length - at) * 1000) + 900)
            check(f'{name}: the stage is off and no drain is left at {w}x{h}',
                  not page.evaluate('window.__pubbyFx.active()') and page.locator('.fx-drain').count() == 0,
                  f'active={page.evaluate("window.__pubbyFx.active()")} drains={page.locator(".fx-drain").count()}')
            check(f'{name}: no page errors at {w}x{h}', not errors, '; '.join(errors[:3]))
            ctx.close()

    # A tap on the winner ends it, and the tap goes to the stage, not to the button under it.
    ctx, page, errors = open_home(390, 844)
    page.evaluate("window.__pubbyFx.win(['Asha'], false)")
    page.wait_for_timeout(1200)
    hit = page.evaluate("(() => { const e = document.elementFromPoint(195, 400); return e ? e.className + '' : ''; })()")
    check('the winner scene takes the tap (the stage is on top)', 'fx-stage' in hit and 'taps' in hit, hit)
    page.mouse.click(195, 400)
    page.wait_for_timeout(400)
    check('a tap ends the winner scene', not page.evaluate('window.__pubbyFx.active()'))
    check('the tap pressed nothing: still on the home screen', page.locator('main.home').count() == 1 and page.get_by_role('button', name='Single player').count() == 1)
    check('no page errors in the tap check', not errors, '; '.join(errors[:3]))
    ctx.close()

    # Settings (test build) has the three buttons.
    ctx, page, errors = open_home(390, 844)
    page.locator('#app .sound-btn').click()
    page.wait_for_timeout(400)
    check('Settings has the three test buttons', page.locator('.moment-btn').count() == 3, page.locator('.moment-btn').count())
    page.locator('.moment-btn[data-moment="ult"]').click()
    page.wait_for_timeout(600)
    check('the Ultimate Round test button plays the intro', page.evaluate('window.__pubbyFx.active()'))
    ctx.close()


def sheet_over_slap_check(browser, limit_s=150):
    """9bw.X item 1 (5.2.2): a slap over a real open Stats sheet. Stats is in the pop-up stack of the game frame (the
    stack that .game-extra holds), and it opens once the person has no cards left (canShowStats), so the bot plays the
    person out first. The sheet's area is screenshotted before the slap and at the hit + 0.1 s: the two must be the same."""
    from PIL import Image, ImageChops
    from solo_check import BOT, start_solo
    out = ROOT / 'testbed' / 'out'
    out.mkdir(exist_ok=True)
    name = '9bw.X item 1'
    t0 = _part(name)
    ctx, page, errors = fresh(browser, 390, 844, '?fx=1')
    page.wait_for_selector('main.home', timeout=8000)
    splash_done(page)
    page.wait_for_timeout(300)
    start_solo(page)
    page.evaluate(BOT)
    found = False
    while time.time() - t0 < limit_s:
        if page.locator('.stats-btn').count():
            found = True
            break
        page.evaluate('cfg => window.pubbyBot.step(cfg)', LAST_CFG)
        page.wait_for_timeout(40)
    check('9bw.X item 1: the person is out, so the Stats button shows', found)
    if not found:
        _end(name, t0, False)
        ctx.close()
        return
    page.locator('.stats-btn').first.click()
    page.wait_for_selector('.stats-sheet', timeout=3000)
    page.wait_for_timeout(500)
    has = page.locator('.game-extra.has-sheet').count()
    layer_z = page.evaluate("() => +getComputedStyle(document.querySelector('.game-extra.has-sheet')).zIndex") if has else -1
    stage_z = page.evaluate("() => +getComputedStyle(document.querySelector('.fx-stage')).zIndex")
    check('9bw.X item 1: the open sheet sits in a layer above the scene canvas', has == 1 and layer_z > stage_z, f'has={has} {layer_z} vs {stage_z}')
    box = page.locator('.stats-sheet').bounding_box()
    before = str(out / 'sheet-before-slap.png')
    after = str(out / 'sheet-under-slap.png')
    page.screenshot(path=before, clip=box)
    info = page.evaluate("() => window.__pubbyFx.slap('hearts', 'short')")
    page.evaluate('(t) => window.__pubbyFx.seek(t)', info['hit'] + 0.1)
    page.wait_for_timeout(60)
    page.screenshot(path=after, clip=box)
    a = Image.open(before).convert('RGB')
    b = Image.open(after).convert('RGB')
    diff = ImageChops.difference(a, b)
    changed = sum(1 for px in diff.getdata() if max(px) > 16)
    check('9bw.X item 1: the Stats sheet area is the same during a slap (short)', changed == 0, f'{changed} pixels changed')
    page.evaluate('() => window.__pubbyFx.seek(99)')
    page.wait_for_function('() => !window.__pubbyFx.active()', timeout=8000)
    check('9bw.X item 1: no page errors in the sheet-over-slap check', not errors, '; '.join(errors[:3]))
    _end(name, t0, True)
    ctx.close()


def last_names_checks(browser):
    """9bw.X item 5 (5.2.2): last place in all six styles, with the names Amy, Gyöngyi and Maximilian Longname, at
    390x844 and 740x360. Each scene is screenshotted at 1.4 s (testbed/out/last-<w>-s<style>-n<name>.png) for the eye check."""
    out = ROOT / 'testbed' / 'out'
    out.mkdir(exist_ok=True)
    names = ['Amy', 'Gyöngyi', 'Maximilian Longname']
    for w, h in [(390, 844), (740, 360)]:
        ctx, page, errors = fresh(browser, w, h, '?fx=1')
        page.wait_for_selector('main.home', timeout=8000)
        splash_done(page)
        page.wait_for_timeout(300)
        for i in range(6):
            page.locator('#app .sound-btn').click()
            page.wait_for_timeout(400)
            page.locator('#app .style-choices .style-choice').nth(i).click()
            page.wait_for_timeout(900)
            page.locator('#app .sound-sheet').get_by_role('button', name='Close').click()
            page.wait_for_timeout(300)
            for j, name in enumerate(names):
                page.evaluate('(n) => window.__pubbyFx.last(n)', name)
                page.wait_for_timeout(1400)
                page.screenshot(path=str(out / f'last-{w}-s{i}-n{j}.png'))
                try:
                    page.wait_for_function('() => !window.__pubbyFx.active()', timeout=8000)
                except Exception:  # noqa: BLE001
                    pass
        check(f'9bw.X item 5: no page errors in last place at {w}x{h} (six styles, three names)', not errors, '; '.join(errors[:3]))
        ctx.close()


LAST_CFG = {'players': 4, 'rounds': 6, 'manualDeal': False, 'swap': False, 'reshuffle': False, 'ultimate': False,
            'voteYes': True, 'forfeitChance': 0.0, 'anyForfeitChance': 1.0, 'jokers': True, 'stayAtEnd': False}


def real_last_place(browser, w, h, limit_s=120):
    """9bw.T item 7 (5.2.0 fix): a solo game in which the person forfeits when Forfeit shows (two taps, by bot.js).
    Returns (ctx, page, errors, shown): shown is true once a last-place pop-up is on screen."""
    from solo_check import BOT, start_solo
    ctx, page, errors = fresh(browser, w, h, '?fx=1')
    page.wait_for_selector('main.home', timeout=8000)
    splash_done(page)
    page.wait_for_timeout(300)
    start_solo(page)
    page.evaluate(BOT)
    t0 = time.time()
    while time.time() - t0 < limit_s:
        if page.locator('.popup.fx-last').count():
            return ctx, page, errors, True
        page.evaluate('cfg => window.pubbyBot.step(cfg)', LAST_CFG)
        page.wait_for_timeout(40)
    return ctx, page, errors, False


def last_real_checks(browser):
    """9bw.T item 7 (5.2.0 fix): a real last place at 390x844 and 740x360: dark words on the cream pills, the pop-up
    below the word, a screenshot, and the scene gone once the pop-up is tapped."""
    out = ROOT / 'testbed' / 'out'
    out.mkdir(exist_ok=True)
    for w, h in [(390, 844), (740, 360)]:
        ctx, page, errors, shown = real_last_place(browser, w, h)
        check(f'{w}x{h}: a real last-place pop-up shows after a forfeit', shown)
        if not shown:
            ctx.close()
            continue
        page.wait_for_timeout(2200)
        box = page.evaluate("() => { const b = document.querySelector('.popup.fx-last .round-end-box'); if (!b) return null; const s = getComputedStyle(b); return [s.color, s.backgroundColor]; }")
        check(f'{w}x{h}: the words are dark text on a cream pill', box is not None and box[0] == 'rgb(29, 29, 27)' and box[1] == 'rgb(251, 246, 233)', box)
        pop_top = page.evaluate("() => document.querySelector('.popup.fx-last').getBoundingClientRect().top")
        word_y = page.evaluate("() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--fx-last-y'))")
        check(f'{w}x{h}: the pop-up top is at the word line (below the word centre)', abs(pop_top - word_y) < 2, f'{pop_top} vs {word_y}')
        page.screenshot(path=str(out / f'last-real-{w}.png'))
        page.mouse.click(10, 10)
        page.wait_for_timeout(1200)
        check(f'{w}x{h}: a tap ends it: no drain and no stage left', page.locator('.fx-drain').count() == 0 and page.locator('.fx-stage.on').count() == 0,
              f'drain={page.locator(".fx-drain").count()} stage={page.locator(".fx-stage.on").count()}')
        check(f'{w}x{h}: no page errors in the real last place', not errors, '; '.join(errors[:3]))
        ctx.close()


def style_copy_checks(browser):
    """9bw.U item 2 (5.2.0 fix): the style wipe and the Settings close keep the switches and the sliders."""
    ctx, page, errors = fresh(browser, 390, 790)
    page.wait_for_selector('canvas.logo-art', timeout=8000)
    splash_done(page)
    page.wait_for_timeout(800)
    page.locator('#app .sound-btn').click()
    page.wait_for_timeout(400)
    page_state = page.evaluate("() => ({ checked: document.querySelectorAll('#app input[type=checkbox]:checked').length, ranges: [...document.querySelectorAll('#app input[type=range]')].map((e) => e.value) })")
    check('Settings shows switches and sliders before the change', page_state['checked'] > 0 and len(page_state['ranges']) > 0, page_state)
    page.locator('#app .theme-row .style-choice:has-text("Neon 80s")').first.click()
    page.wait_for_timeout(150)
    copy_state = page.evaluate("() => ({ checked: document.querySelectorAll('.fxg input[type=checkbox]:checked').length, ranges: [...document.querySelectorAll('.fxg input[type=range]')].map((e) => e.value) })")
    check('a style change keeps the switches on in the sweep', copy_state['checked'] == page_state['checked'], f'{copy_state} vs {page_state}')
    check('a style change keeps the slider values in the sweep', sorted(copy_state['ranges']) == sorted(page_state['ranges']), f'{copy_state["ranges"]} vs {page_state["ranges"]}')
    page.wait_for_timeout(900)
    page.locator('#app .sound-sheet').get_by_role('button', name='Close').click()
    page.wait_for_timeout(60)
    close_state = page.evaluate("() => ({ checked: document.querySelectorAll('.fxg input[type=checkbox]:checked').length, ranges: [...document.querySelectorAll('.fxg input[type=range]')].map((e) => e.value) })")
    check('closing Settings keeps the switches in its copy', close_state['checked'] == page_state['checked'], f'{close_state} vs {page_state}')
    check('closing Settings keeps the slider values in its copy', sorted(close_state['ranges']) == sorted(page_state['ranges']), f'{close_state["ranges"]} vs {page_state["ranges"]}')
    check('no page errors in the style sweep', not errors, '; '.join(errors[:3]))
    ctx.close()


def logo_crash_check(p):
    """9bw.U item 3 (5.2.0 fix): a GPU process crash (as after a background) must not leave the menu logo blank."""
    import os
    out = ROOT / 'testbed' / 'out'
    out.mkdir(exist_ok=True)
    browser = pwbrowser.launch(p, args=['--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--force-gpu-rasterization',
                                        '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(APP)
    page.wait_for_selector('main.home', timeout=8000)
    splash_done(page)
    page.wait_for_timeout(800)
    count_js = ("() => { const c = document.querySelector('canvas.logo-art'); if (!c || !c.width) return -1; "
                "const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; "
                "for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; }")
    before = page.evaluate(count_js)
    cdp = browser.new_browser_cdp_session()
    try:
        cdp.send('Browser.crashGpuProcess')
    except Exception as e:  # noqa: BLE001
        check('the GPU process can be crashed for the check', False, str(e)[:120])
    page.wait_for_timeout(3000)
    after = page.evaluate(count_js)
    box = page.locator('canvas.logo-art').bounding_box()
    if box:
        page.screenshot(path=str(out / 'logo-after-crash.png'), clip=box)
    check('the logo was drawn before the crash', before > 0, before)
    check('the logo is drawn again after the GPU process crash', after > 0, after)
    check('no page errors in the logo check', not errors, '; '.join(errors[:3]))
    ctx.close()
    browser.close()


# ---------------------------------------------------------------------------
# 9bw.V (5.2.1): the end of a round (last place over the table, then the tap, then the results), Skip, the Ultimate
# Round intro, and slaps (no pop-up). Real solo games through testbed/bot.js, at 390x844, with ?fx=1.
# ---------------------------------------------------------------------------

def _visible_text(page):
    return page.evaluate("() => document.body.innerText")


def _poll(page, fn, limit_s, step_ms=40):
    t0 = time.time()
    while time.time() - t0 < limit_s:
        got = fn()
        if got:
            return got
        page.wait_for_timeout(step_ms)
    return None


RUN_LIMIT_S = 120  # 9bw.W item 4 (5.2.1): every real-game part of this section has this limit, and prints its start and end.


def _part(name):
    print(f'-- start: {name} (limit {RUN_LIMIT_S} s)', flush=True)
    return time.time()


def _end(name, t0, ok):
    print(f'-- end: {name} after {time.time() - t0:.0f} s, {"ok" if ok else "stuck or failed"}', flush=True)


def final_forfeit_check(browser, w=390, h=844):
    """(a) A forfeit: last place is over the table (no results), then the tap line, then the results with no pop-up."""
    from solo_check import BOT, start_solo
    name = f'(a) forfeit {w}'
    t0 = _part(name)
    ctx, page, errors = fresh(browser, w, h, '?fx=1')
    page.wait_for_selector('main.home', timeout=8000)
    splash_done(page)
    page.wait_for_timeout(300)
    start_solo(page)
    page.evaluate(BOT)
    page.evaluate("() => { window.__holdFinal = true; }")
    on_table = None
    while time.time() - t0 < RUN_LIMIT_S:
        if page.locator('.popup.fx-last').count():
            on_table = (page.locator('.round-table').count() > 0, page.locator('.results-frame').count() == 0)
            page.screenshot(path=str(ROOT / 'testbed' / 'out' / f'final-forfeit-{w}.png'))
            break
        page.evaluate('cfg => window.pubbyBot.step(cfg)', LAST_CFG)
        page.wait_for_timeout(40)
    check(f'(a) {w}: a forfeit shows last place with the round still on the table', on_table == (True, True), on_table)
    if on_table is None:
        _end(name, t0, False)
        ctx.close()
        return
    tap_line = _poll(page, lambda: page.get_by_text('Tap to see the results').count() > 0 and page.locator('.popup-overlay').count() == 0, 12)
    check(f'(a) {w}: then the "Tap to see the results" line, with no pop-up over it', bool(tap_line))
    check(f'(a) {w}: no results screen before the tap', page.locator('.results-frame').count() == 0)
    if tap_line:
        page.locator('.final-trick').click()
    results = _poll(page, lambda: page.locator('.results-frame').count() > 0, 15)
    check(f'(a) {w}: after the tap, the results screen with no pop-up', bool(results) and page.locator('.popup-overlay').count() == 0)
    check(f'(a) {w}: no page errors', not errors, '; '.join(errors[:3]))
    _end(name, t0, True)
    ctx.close()


def final_skip_check(browser, w=390, h=844):
    """(b) Skip to end of round (in the ☰ menu while only computer players are to move): last place shows over the table,
    then the results, and no tap line."""
    from solo_check import BOT, start_solo
    name = f'(b) skip {w}'
    t0 = _part(name)
    ctx, page, errors = fresh(browser, w, h, '?fx=1')
    page.wait_for_selector('main.home', timeout=8000)
    splash_done(page)
    page.wait_for_timeout(300)
    start_solo(page)
    page.evaluate(BOT)
    clicked = False
    last_menu = 0.0
    while time.time() - t0 < RUN_LIMIT_S:
        b = page.get_by_role('button', name='Skip to end of round', exact=True)
        if b.count() and b.first.is_visible():
            b.first.click()
            clicked = True
            break
        if time.time() - last_menu > 3 and page.get_by_role('button', name='Close menu').count() == 0 and page.get_by_role('button', name='Menu', exact=True).count():
            page.get_by_role('button', name='Menu', exact=True).first.click()
            last_menu = time.time()
        page.evaluate('cfg => window.pubbyBot.step(cfg)', LAST_CFG)
        page.wait_for_timeout(40)
    check(f'(b) {w}: Skip to end of round was tapped', clicked)
    shown = _poll(page, lambda: page.locator('.popup.fx-last').count() > 0 and page.locator('.round-table').count() > 0, 60)
    check(f'(b) {w}: after Skip, the new last place shows over the table', bool(shown))
    if shown:
        page.screenshot(path=str(ROOT / 'testbed' / 'out' / f'final-skip-{w}.png'))
    results = _poll(page, lambda: page.locator('.results-frame').count() > 0, 60)
    check(f'(b) {w}: then the results, and no tap line was needed', bool(results) and page.get_by_text('Tap to see the results').count() == 0)
    check(f'(b) {w}: no page errors', not errors, '; '.join(errors[:3]))
    _end(name, t0, bool(results))
    ctx.close()


def final_ultimate_check(browser, w=390, h=844):
    """(c) One round, the Ultimate Round vote (bot.js calls it, confirms it and starts it): the intro is on before any
    'New seats' text; then last place and the winner, both over the table; then the tap line, then the game-over screen."""
    from solo_check import BOT, start_solo
    name = f'(c) ultimate {w}'
    t0 = _part(name)
    ctx, page, errors = fresh(browser, w, h, '?fx=1')
    page.wait_for_selector('main.home', timeout=8000)
    splash_done(page)
    page.wait_for_timeout(300)
    start_solo(page)
    page.evaluate(BOT)
    cfg = dict(LAST_CFG, rounds=1, ultimate=True, stayAtEnd=False)
    intro_first = None
    last_on_table = False
    win_on_table = False
    tap_line = False
    done = False
    while time.time() - t0 < RUN_LIMIT_S:
        if page.locator('.fx-stage.taps.on').count() and intro_first is None:
            intro_first = page.evaluate("() => document.body.innerText.includes('New seats') === false")
            page.screenshot(path=str(ROOT / 'testbed' / 'out' / f'final-ult-intro-{w}.png'))
        if page.locator('.popup.fx-last').count() and page.locator('.round-table').count() and not page.locator('.results-frame').count():
            last_on_table = True
        if last_on_table and page.locator('.fx-stage.taps.on').count() and page.locator('.round-table').count():
            win_on_table = True
        if intro_first is not None and page.get_by_text('Tap to see the results').count():
            tap_line = True
        if tap_line and page.locator('.results-frame').count():
            done = True
            break
        page.evaluate('cfg => window.pubbyBot.step(cfg)', cfg)
        page.wait_for_timeout(40)
    check(f'(c) {w}: the Ultimate Round intro is on before any "New seats" text', intro_first is True, intro_first)
    check(f'(c) {w}: last place came over the table', last_on_table)
    check(f'(c) {w}: then the winner over the table', win_on_table)
    check(f'(c) {w}: then the "Tap to see the results" line', tap_line)
    check(f'(c) {w}: then the game-over screen', done)
    check(f'(c) {w}: no page errors', not errors, '; '.join(errors[:3]))
    _end(name, t0, done)
    ctx.close()


def final_slap_checks(browser, w=390, h=844):
    """(d) no slap pop-up at all (no .popup-overlay text with "slapped" or "SLAP!").
    (e) with the Stats sheet open, no slap pop-up comes over it. Stats opens only once the person has no cards
    (canShowStats), so the run reports (e) as NOT REACHED when the person never gets there; it is not a pass."""
    from solo_check import BOT, start_solo
    name = f'(d) slaps {w}'
    t0 = _part(name)
    ctx, page, errors = fresh(browser, w, h, '?fx=1')
    page.wait_for_selector('main.home', timeout=8000)
    splash_done(page)
    page.wait_for_timeout(300)
    start_solo(page)
    page.evaluate(BOT)
    slap_pop = []
    slap_over_stats = []
    slaps = 0
    stats_opened = False
    while time.time() - t0 < RUN_LIMIT_S:
        for tx in page.locator('.popup-overlay').all_inner_texts():
            if 'slapped' in tx or 'SLAP!' in tx:
                slap_pop.append(tx[:60])
                if page.locator('.stats-sheet').count():
                    slap_over_stats.append(tx[:60])
        slaps = max(slaps, page.evaluate("() => { try { const g = JSON.parse(localStorage.getItem('pubby.currentGame') || 'null'); return g ? g.session.log.filter(e => e.event.type === 'slapped').length : 0; } catch (e) { return 0; } }"))
        if not stats_opened and page.get_by_role('button', name='Stats', exact=True).count():
            page.get_by_role('button', name='Stats', exact=True).first.click()
            stats_opened = True
        if stats_opened and slaps >= 2:
            break
        if page.locator('.results-frame').count():
            break
        page.evaluate('cfg => window.pubbyBot.step(cfg)', LAST_CFG)
        page.wait_for_timeout(40)
    check(f'(d) {w}: the game had slaps ({slaps})', slaps >= 1, slaps)
    check(f'(d) {w}: no slap pop-up at all, the first one included ({slap_pop[:2]})', not slap_pop)
    if stats_opened:
        check(f'(e) {w}: the Stats sheet was open, and no slap pop-up came over it', not slap_over_stats, slap_over_stats[:2])
    else:
        print(f'NOT REACHED (e) {w}: the Stats sheet never opened (the person had cards to the end); not a pass', flush=True)
    check(f'(d) {w}: no page errors', not errors, '; '.join(errors[:3]))
    _end(name, t0, True)
    ctx.close()


def final_stage_checks(browser):
    final_forfeit_check(browser)
    final_skip_check(browser)
    final_ultimate_check(browser)
    final_slap_checks(browser)


def main():
    with sync_playwright() as p:
        browser = pwbrowser.launch(p)

        # 1. The opening plays and ends on the menu.
        ctx, page, errors = fresh(browser, query='?splash=1')
        page.wait_for_selector('main.home', timeout=8000)
        # 9bx.G (5.3.1): the opening waits for "Tap to start" once the words are in; the tap ends it.
        page.wait_for_selector('.splash-tap-text.ready', state='attached', timeout=8000)
        page.mouse.click(195, 400)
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
        # 4d2. 9bw.X item 1 (5.2.2): a slap over a real open sheet.
        sheet_over_slap_check(browser)

        # 4e. 9bw.S (5.2.0): the Ultimate Round intro, the winner and last place.
        big_checks(browser)
        # 4e3. 9bw.X item 5 (5.2.2): last place in six styles and three names, for the screenshots.
        last_names_checks(browser)

        # 4e2. 9bw.V (5.2.1): the end of a round, Skip, the Ultimate Round intro, and no slap pop-up.
        final_stage_checks(browser)

        # 4f. 9bw.T item 7 (5.2.0 fix): a real last place; 9bw.U item 2 and 3 (5.2.0 fix): the style sweep and the logo.
        last_real_checks(browser)
        style_copy_checks(browser)
        logo_crash_check(p)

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
