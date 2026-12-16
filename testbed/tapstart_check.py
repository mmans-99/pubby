"""9bx (5.3.0), 9bx.G (5.3.1): "Tap to start" in the opening, in the built app (dist/index.html), over http.

The tap is asked for in the long opening whatever the sound setting (9bx.G.1). Chromium runs with the autoplay policy
that Samsung Internet behaves like (the sound waits for a tap) for most cases; one case uses Playwright's default
(sound allowed). State is read through a CDP session with userGesture false, because page.evaluate counts as a user
gesture. Taps are real mouse clicks from Playwright.

Checks:
- music on, no tap: after 10 s the words are there, no track plays, the opening is still on (9bx.F.1, F.6 too);
- a tap in the middle: the menu track starts within 1 s, the opening ends and the menu is usable within 1.6 s,
  no Settings sheet opens, no button underneath is pressed, and no .splash-tap is left;
- music off: the words come in and wait, no track plays, a tap ends the opening with the menu usable (9bx.G.1);
- sound allowed (default autoplay): the words come in and wait, no track plays before the tap;
- a tap at about 1 s: no words (the tap skipped the opening and unlocked the sound);
- resize at 0.6 s and at 2.0 s into the opening: still running, the words come in and stay on screen (9bx.G.3);
- resize 0.2 s after the tap, during the slide: the logo lands where a run that was at that size all along lands
  (the landing is read every frame, so this compares the final canvas centre of the two runs);
- hidden page for 2 s while it waits: the opening carries on and waits again when visible;
- reload: it waits again;
- no page errors.

Usage: npm run build (PUBBY_TEST=1) && python3 testbed/tapstart_check.py
"""
import io
import mimetypes
import pathlib
import sys
import time

from PIL import Image
from playwright.sync_api import sync_playwright

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from pwbrowser import launch  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST = ROOT / 'dist'
ORIGIN = 'http://pubby.test'
results = []
AUTOPLAY = ['--autoplay-policy=document-user-activation-required']
IGNORE = ['--autoplay-policy=no-user-gesture-required']
SOUND_ON = "try { localStorage.setItem('pubby.sound.v2', JSON.stringify({ musicOn: true, musicVol: 40, sfxOn: true, sfxVol: 60 })); } catch (e) {}"
SOUND_OFF = "try { localStorage.setItem('pubby.sound.v2', JSON.stringify({ musicOn: false, musicVol: 40, sfxOn: true, sfxVol: 60 })); } catch (e) {}"
# Samples the centre of the cream pixels on the stage canvas every frame; the last sample before the canvas clears is the
# final frame of the opening (window.__bright, in CSS px).
SAMPLER = """(() => {
  window.__bright = null;
  const f = () => {
    const c = document.querySelector('.fx-stage');
    if (c && c.classList.contains('on') && c.width > 0) {
      const g = c.getContext('2d');
      const d = g.getImageData(0, 0, c.width, c.height).data;
      let sx = 0, sy = 0, n = 0;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i] > 240 && d[i + 1] > 230 && d[i + 2] > 200 && d[i + 3] > 200) {
          const p = i / 4;
          sx += p % c.width;
          sy += Math.floor(p / c.width);
          n++;
        }
      }
      const k = c.width / window.innerWidth;
      if (n > 50) window.__bright = { x: sx / n / k, y: sy / n / k, n };
    }
    requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
})()"""


def check(ok, what):
    results.append(bool(ok))
    print(('PASS ' if ok else 'FAIL ') + what, flush=True)


def serve(route):
    url = route.request.url
    if not url.startswith(ORIGIN):
        return route.abort()
    rel = url[len(ORIGIN):].split('?')[0].lstrip('/') or 'index.html'
    path = DIST / rel
    if not path.is_file():
        return route.fulfill(status=404, body='not found')
    ctype = mimetypes.guess_type(str(path))[0] or 'application/octet-stream'
    return route.fulfill(path=str(path), content_type=ctype)


def js(cdp, expr):
    """Reads the page without a user gesture (a plain page script read)."""
    r = cdp.send('Runtime.evaluate', {'expression': expr, 'returnByValue': True, 'userGesture': False})
    return r.get('result', {}).get('value')


def poll(cdp, expr, timeout):
    """Seconds until expr is true, or None after timeout."""
    t0 = time.time()
    while time.time() - t0 < timeout:
        if js(cdp, expr):
            return time.time() - t0
        time.sleep(0.03)
    return None


def open_page(p, sound_on, size=(390, 844), autoplay=AUTOPLAY, ignore=IGNORE):
    browser = launch(p, args=autoplay, ignore_default_args=ignore)
    ctx = browser.new_context(viewport={'width': size[0], 'height': size[1]}, has_touch=True)
    ctx.route(f'{ORIGIN}/**', serve)
    ctx.add_init_script(SOUND_ON if sound_on else SOUND_OFF)
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    cdp = ctx.new_cdp_session(page)
    page.goto(f'{ORIGIN}/index.html?splash=1')
    return browser, page, cdp, errors


WORDS_IN_VIEW = """(() => {
  const t = document.querySelector('.splash-tap-text');
  if (!t) return false;
  const r = t.getBoundingClientRect();
  return r.top >= 24 && r.bottom <= window.innerHeight - 24 && r.width > 0;
})()"""
WAITING = "document.documentElement.getAttribute('data-splash') === '' && !!document.querySelector('.splash-tap-text.ready')"
OPENING = "document.documentElement.hasAttribute('data-splash')"
ENDED = "!document.documentElement.hasAttribute('data-splash')"


def test_no_tap_then_tap(p):
    browser, page, cdp, errors = open_page(p, sound_on=True)
    got = poll(cdp, WAITING, 8)
    check(got is not None, f'music on, no tap: the words come in after the rise (at {got and round(got, 2)} s)')
    time.sleep(max(0, 10 - (got or 0)))
    check(js(cdp, WAITING), 'after 10 s with no tap: still waiting, the words are there')
    check(js(cdp, WORDS_IN_VIEW), 'the words are on screen (24 px inside the edges)')
    check(js(cdp, 'window.pubbySound.track() === null'), 'no track plays while it waits')
    check(js(cdp, 'navigator.userActivation.hasBeenActive === false'), 'no user activation before the tap (the check is valid)')
    check(js(cdp, "getComputedStyle(document.querySelector('.splash-tap')).outlineStyle === 'none'"), '9bx.F.1: no ring on the full-screen button while waiting')
    shot = Image.open(io.BytesIO(page.screenshot())).convert('RGB')
    W, H = shot.size
    px = shot.load()
    edge = 0
    for x in range(W):
        for y in list(range(12)) + list(range(H - 12, H)):
            r, g, b = px[x, y]
            if r > 200 and 160 < g < 215 and b < 120:
                edge += 1
    for y in range(H):
        for x in list(range(12)) + list(range(W - 12, W)):
            r, g, b = px[x, y]
            if r > 200 and 160 < g < 215 and b < 120:
                edge += 1
    check(edge < 5, f'9bx.F.6: the 12 px at the screen edge show no accent colour (found {edge})')
    top = js(cdp, "document.querySelector('.splash-tap-text').getBoundingClientRect().top")
    stray = 0
    for x in range(W - 20, W):
        for y in range(int(H * 0.2), int(H * 0.6)):
            if sum(px[x, y]) / 3 > 120:
                stray += 1
    for y in range(max(0, int(top) - 36), max(0, int(top) - 4)):
        for x in range(W):
            if sum(px[x, y]) / 3 > 120:
                stray += 1
    check(stray == 0, f'9bx.F.6: no stray painted pixels right of or under the logo after waiting (found {stray})')
    page.keyboard.press('Shift')
    check(js(cdp, "!!document.querySelector('.splash-tap.keyed')"), '9bx.F.1: a key press marks the button keyed (the ring then goes round the words)')
    page.mouse.click(195, 420)
    t_tap = time.time()
    time.sleep(0.06)
    op = js(cdp, "(() => { const t = document.querySelector('.splash-tap-text'); return t ? parseFloat(getComputedStyle(t).opacity) : -1; })()")
    check(op is not None and (0.1 <= op <= 0.95 or op == -1), f'9bx.F.2: 60 ms after the tap the words are fading, not gone at once (opacity {op})')
    t_track = poll(cdp, "window.pubbySound.track() === 'menu'", 3)
    check(t_track is not None and t_track <= 1.0, f'a tap in the middle: the menu track starts within 1 s ({t_track and round(t_track, 2)} s)')
    t_done = poll(cdp, ENDED, 4)
    menu_at = time.time() - t_tap
    check(t_done is not None and menu_at <= 1.6, f'the menu is usable within 1.6 s of the tap ({round(menu_at, 2)} s)')
    check(js(cdp, "!document.querySelector('.sound-overlay') && !document.querySelector('.splash-tap')"), 'no Settings sheet opened and no .splash-tap left')
    check(js(cdp, "!!document.querySelector('main.home')"), 'still on the home screen (no button underneath was pressed)')
    check(not errors, 'no page errors: ' + '; '.join(errors[:3]))
    browser.close()


def test_music_off(p):
    browser, page, cdp, errors = open_page(p, sound_on=False)
    got = poll(cdp, WAITING, 8)
    check(got is not None, 'music off: the words come in and the opening waits (9bx.G.1)')
    time.sleep(1.0)
    check(js(cdp, 'window.pubbySound.track() === null'), 'music off: no track while it waits')
    page.mouse.click(195, 420)
    ended = poll(cdp, ENDED, 4)
    check(ended is not None and js(cdp, "!document.querySelector('.splash-tap')"), 'music off: a tap ends the opening, no words left')
    check(js(cdp, "!!document.querySelector('main.home')"), 'music off: the menu is there after the tap')
    check(js(cdp, 'window.pubbySound.track() === null'), 'music off: no track after the tap either')
    check(not errors, 'music off: no page errors: ' + '; '.join(errors[:3]))
    browser.close()


def test_sound_allowed(p):
    browser, page, cdp, errors = open_page(p, sound_on=True, autoplay=[], ignore=[])
    got = poll(cdp, WAITING, 8)
    check(got is not None, 'sound allowed (default autoplay): the words come in and the opening waits')
    time.sleep(1.0)
    check(js(cdp, 'window.pubbySound.track() === null'), 'sound allowed: no track plays before the tap')
    page.mouse.click(195, 420)
    t_track = poll(cdp, "window.pubbySound.track() === 'menu'", 3)
    check(t_track is not None, 'sound allowed: the menu track starts with the tap')
    check(poll(cdp, ENDED, 4) is not None, 'sound allowed: the opening ends after the tap')
    check(not errors, 'sound allowed: no page errors: ' + '; '.join(errors[:3]))
    browser.close()


def test_early_tap(p):
    browser, page, cdp, errors = open_page(p, sound_on=True)
    poll(cdp, OPENING, 5)
    time.sleep(1.0)
    page.mouse.click(195, 420)
    time.sleep(0.2)
    check(js(cdp, "!document.querySelector('.splash-tap')"), 'a tap at about 1 s: no words (the opening goes straight on)')
    ended = poll(cdp, ENDED, 6)
    check(ended is not None, 'a tap at about 1 s: the opening ends')
    check(not errors, 'early tap: no page errors: ' + '; '.join(errors[:3]))
    browser.close()


def test_resize_during_opening(p):
    browser, page, cdp, errors = open_page(p, sound_on=True)
    poll(cdp, OPENING, 5)
    time.sleep(0.6)
    page.set_viewport_size({'width': 740, 'height': 360})
    time.sleep(0.1)
    check(js(cdp, OPENING), 'resize at 0.6 s: the opening is still running (not ended)')
    got = poll(cdp, WAITING, 8)
    time.sleep(0.5)  # the words' 300 ms fade-in (with its 8 px rise) ends first
    check(got is not None and js(cdp, WORDS_IN_VIEW), 'resize at 0.6 s: it still waits, the words are on screen at 740x360')
    page.mouse.click(195, 180)
    check(poll(cdp, ENDED, 4) is not None, 'resize at 0.6 s: a tap then ends it')
    browser.close()

    browser, page, cdp, errors2 = open_page(p, sound_on=True)
    poll(cdp, OPENING, 5)
    time.sleep(2.0)
    page.set_viewport_size({'width': 740, 'height': 360})
    check(js(cdp, OPENING), 'resize at 2.0 s: the opening is still running')
    got = poll(cdp, WAITING, 8)
    time.sleep(0.5)  # the words' 300 ms fade-in (with its 8 px rise) ends first
    check(got is not None and js(cdp, WORDS_IN_VIEW), 'resize at 2.0 s: it waits, the words are on screen')
    page.mouse.click(195, 180)
    check(poll(cdp, ENDED, 4) is not None, 'resize at 2.0 s: a tap then ends it')
    check(not errors2, 'resize at 2.0 s: no page errors: ' + '; '.join(errors2[:3]))
    browser.close()


def landing(p, resize_after_tap):
    """The final centre of the opening's logo on a 740x360 screen. With resize_after_tap, the screen starts at 390x844
    and is resized to 740x360 0.2 s after the tap; without it the screen is 740x360 all along."""
    size = (390, 844) if resize_after_tap else (740, 360)
    browser, page, cdp, errors = open_page(p, sound_on=True, size=size)
    js(cdp, SAMPLER)
    check(poll(cdp, WAITING, 8) is not None, f'landing run ({"resized" if resize_after_tap else "steady"}): waiting')
    page.mouse.click(size[0] // 2, size[1] // 2)
    if resize_after_tap:
        time.sleep(0.2)
        page.set_viewport_size({'width': 740, 'height': 360})
    poll(cdp, ENDED, 6)
    time.sleep(0.1)
    last = js(cdp, 'window.__bright')
    art = js(cdp, "(() => { const r = document.querySelector('main.home .logo-art')?.getBoundingClientRect(); return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; })()")
    errs = list(errors)
    browser.close()
    return last, art, errs


def test_resize_in_slide(p):
    steady, art_s, e1 = landing(p, resize_after_tap=False)
    moved, art_m, e2 = landing(p, resize_after_tap=True)
    check(steady is not None and moved is not None, 'landing: the logo was sampled in both runs')
    if steady and moved:
        d = ((steady['x'] - moved['x']) ** 2 + (steady['y'] - moved['y']) ** 2) ** 0.5
        check(d <= 1.5, f'resize 0.2 s after the tap: the logo lands where a steady run lands (off by {round(d, 2)} px)')
    check(not (e1 or e2), 'resize in the slide: no page errors')


def test_hidden_and_reload(p):
    browser, page, cdp, errors = open_page(p, sound_on=True)
    poll(cdp, OPENING, 5)
    time.sleep(0.6)
    other = page.context.new_page()
    other.bring_to_front()
    time.sleep(2.0)
    page.bring_to_front()
    check(js(cdp, OPENING), 'hidden for 2 s at 0.6 s: the opening is still on when visible again')
    check(poll(cdp, WAITING, 8) is not None, 'hidden: it waits for the tap after the page is back')
    other.close()
    page.reload()
    check(poll(cdp, WAITING, 8) is not None, 'reload: it waits again')
    page.mouse.click(195, 420)
    check(poll(cdp, ENDED, 4) is not None, 'reload: a tap ends it')
    check(not errors, 'hidden and reload: no page errors: ' + '; '.join(errors[:3]))
    browser.close()


def main():
    with sync_playwright() as p:
        test_no_tap_then_tap(p)
        test_music_off(p)
        test_sound_allowed(p)
        test_early_tap(p)
        test_resize_during_opening(p)
        test_resize_in_slide(p)
        test_hidden_and_reload(p)
    failed = results.count(False)
    print(f'{len(results) - failed} checks passed, {failed} failed', flush=True)
    return 1 if failed else 0


if __name__ == '__main__':
    raise SystemExit(main())
