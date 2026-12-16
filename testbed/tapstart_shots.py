"""9bx.7 (5.3.0): frame numbers and screenshots of "Tap to start" in the built app (dist/index.html).

For each table style (390 x 844) and for two more sizes in two styles: the words' top edge is recorded on every
animation frame (it follows the logo), a screenshot is taken while it waits, and screenshots after the tap at about
0.15, 0.3 and 0.6 s. Numbers go to stdout; the pictures go to testbed/shots/ (git-ignored).

Usage: PUBBY_TEST=1 npm run build && python3 testbed/tapstart_shots.py [style ...]
"""
import mimetypes
import pathlib
import sys
import time

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from pwbrowser import SHOTS, launch  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST = ROOT / 'dist'
ORIGIN = 'http://pubby.test'
STYLES = ['classic', 'pub', 'modern', 'deco', 'neon', 'warehouse']
AUTOPLAY = ['--autoplay-policy=document-user-activation-required']
IGNORE = ['--autoplay-policy=no-user-gesture-required']

# Records the words' top edge on every frame (the words follow the logo), with the time of the frame.
RECORDER = """
window.__tops = [];
(function rec() {
  const e = document.querySelector('.splash-tap-text');
  if (e) window.__tops.push([performance.now(), parseFloat(e.style.top), e.classList.contains('ready') ? 1 : 0]);
  requestAnimationFrame(rec);
})();
"""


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
    r = cdp.send('Runtime.evaluate', {'expression': expr, 'returnByValue': True, 'userGesture': False})
    return r.get('result', {}).get('value')


def poll(cdp, expr, timeout):
    t0 = time.time()
    while time.time() - t0 < timeout:
        if js(cdp, expr):
            return True
        time.sleep(0.03)
    return False


def run(p, style, size, tag):
    browser = launch(p, args=AUTOPLAY, ignore_default_args=IGNORE)
    ctx = browser.new_context(viewport={'width': size[0], 'height': size[1]}, has_touch=True)
    ctx.route(f'{ORIGIN}/**', serve)
    settings = '{"musicOn":true,"musicVol":40,"sfxOn":true,"sfxVol":60}'
    ctx.add_init_script("try { localStorage.setItem('pubby.theme.v1', '%s'); localStorage.setItem('pubby.sound.v2', '%s'); } catch (e) {}" % (style, settings))
    ctx.add_init_script(RECORDER)
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    cdp = ctx.new_cdp_session(page)
    page.goto(f'{ORIGIN}/index.html?splash=1')
    ok = poll(cdp, "!!document.querySelector('.splash-tap-text.ready')", 8)
    if not ok:
        print(f'{tag}: the words never came in', flush=True)
        browser.close()
        return False
    time.sleep(1.0)
    page.screenshot(path=f'{SHOTS}/tap_{tag}_wait.png')
    tops = js(cdp, 'window.__tops') or []
    waiting = [t[1] for t in tops if t[2] == 1]
    rise = [t[1] for t in tops if t[2] == 0]
    # Frame-to-frame change: the rise (from the words' first frame), then the wait (the float only).
    d_rise = [abs(b - a) for a, b in zip(rise, rise[1:])]
    d_wait = [abs(b - a) for a, b in zip(waiting, waiting[1:])]
    print(f'{tag}: frames before ready {len(rise)} (first step {rise[0] - rise[1]:.2f} px, '
          f'largest step {max(d_rise) if d_rise else 0:.2f} px, total rise {rise[0] - rise[-1]:.1f} px); '
          f'waiting frames {len(waiting)} (largest step {max(d_wait) if d_wait else 0:.3f} px, '
          f'range {max(waiting) - min(waiting):.2f} px)', flush=True)
    click_at = js(cdp, 'performance.now()')
    page.mouse.click(size[0] / 2, size[1] * 0.55)
    for label, want in (('0.15', 0.15), ('0.3', 0.3), ('0.6', 0.6)):
        while (js(cdp, 'performance.now()') - click_at) / 1000 < want:
            time.sleep(0.01)
        page.screenshot(path=f'{SHOTS}/tap_{tag}_after_{label}.png')
        real = (js(cdp, 'performance.now()') - click_at) / 1000
        print(f'  shot after tap at {real:.2f} s', flush=True)
    time.sleep(0.8)
    left = js(cdp, "!!document.querySelector('.splash-tap') || document.documentElement.hasAttribute('data-splash')")
    print(f'  after the opening: words or splash left: {left}', flush=True)
    if errors:
        print('  page errors: ' + '; '.join(errors[:3]), flush=True)
    browser.close()
    return not left and not errors


def main():
    args = sys.argv[1:]
    jobs = []
    for s in (args or STYLES):
        jobs.append((s, (390, 844), f'{s}_390'))
    if not args:
        jobs.append(('classic', (740, 360), 'classic_740x360'))
        jobs.append(('neon', (740, 360), 'neon_740x360'))
        jobs.append(('classic', (820, 1180), 'classic_820x1180'))
        jobs.append(('neon', (820, 1180), 'neon_820x1180'))
    ok = True
    with sync_playwright() as p:
        for style, size, tag in jobs:
            ok = run(p, style, size, tag) and ok
    print('all shots taken and no page errors' if ok else 'some run had a problem', flush=True)
    return 0 if ok else 1


if __name__ == '__main__':
    raise SystemExit(main())
