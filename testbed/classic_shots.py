"""9bl.H.4.4 (4.0.0): Classic against main. Screenshots at 390 x 844 of the same screens in two built apps:
main (3.12.0, the look Classic must match) and this build on Classic (the default with no saved choice).

Screens per build: home, a single-player table mid-trick, a SLAP! pop-up (its markup is put on the page the same
way game.ts draws it, since a real SLAP! can't be forced), and the results screen of a one-round game.
Output: testbed/shots/classic/<build>-<screen>.png, plus side-by-side pictures when Pillow is installed.

Usage: npm run build (here) and, in the main worktree (../pubby-main), npm run build; then
       python3 testbed/classic_shots.py <path to main dist/index.html>
"""
import pathlib
import re
import sys

from playwright.sync_api import sync_playwright

from pwbrowser import launch

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
BOT = (HERE / 'bot.js').read_text(encoding='utf-8')
OUT = HERE / 'shots' / 'classic'
MAIN = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ROOT.parent / 'pubby-main' / 'dist' / 'index.html').resolve()
THIS = (ROOT / 'dist' / 'index.html').resolve()
SLAP_MARKUP = (
    '<div class="overlay popup-overlay" id="shot-slap"><div class="popup slap" role="alert">'
    '<div class="slap-word" aria-label="Slap!">SLAP!</div>'
    '<div class="slap-who">Amy slapped Ben</div>'
    '<div class="small">Ben picks up 3 cards and leads.</div>'
    '<div class="tap-hint small">Tap anywhere</div></div></div>'
)


def run(p, dist, tag):
    OUT.mkdir(parents=True, exist_ok=True)
    browser = launch(p)
    ctx = browser.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    ctx.route('http*://**', lambda route: route.abort())
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.clock.install()
    page.goto(dist.as_uri())
    page.wait_for_selector('h1:has-text("Pubby")')
    page.wait_for_timeout(300)
    page.screenshot(path=str(OUT / f'{tag}-home.png'))

    page.get_by_role('button', name='Play against the computer').click()
    page.get_by_role('heading', name='Computer players').wait_for()
    if page.get_by_role('button', name='Sam', exact=True).count() == 0:
        page.get_by_label('New profile name').fill('Sam')
        page.get_by_role('button', name='Add', exact=True).click()
    page.get_by_role('button', name='Sam', exact=True).click()
    page.get_by_role('button', name=re.compile(r'Start game')).click()
    page.wait_for_selector('.round-table')
    page.evaluate(BOT)
    cfg = {'players': 4, 'rounds': 1, 'manualDeal': False, 'swap': True, 'reshuffle': False,
           'ultimate': False, 'voteYes': True, 'forfeitChance': 0.2, 'jokers': True, 'stayAtEnd': False,
           'holdVotes': False, 'holdTakes': False, 'callerNot': 'Sam'}
    cards = 0
    shot_table = False
    for _ in range(4000):
        acted = page.evaluate('cfg => window.pubbyBot.step(cfg)', cfg)
        page.clock.run_for(500)
        if isinstance(acted, str) and acted.startswith('play '):
            cards += 1
        if cards >= 6 and not shot_table:
            page.screenshot(path=str(OUT / f'{tag}-table.png'))
            shot_table = True
            break
    page.evaluate("(m) => document.body.insertAdjacentHTML('beforeend', m)", SLAP_MARKUP)
    page.wait_for_timeout(100)
    page.screenshot(path=str(OUT / f'{tag}-slap.png'))
    page.evaluate("() => document.getElementById('shot-slap')?.remove()")

    for _ in range(6000):
        if page.locator('.results-tabs, .results-footer').count() > 0:
            break
        page.evaluate('cfg => window.pubbyBot.step(cfg)', cfg)
        page.clock.run_for(500)
    page.wait_for_timeout(200)
    page.screenshot(path=str(OUT / f'{tag}-results.png'))
    reached = page.locator('.results-tabs, .results-footer').count() > 0
    browser.close()
    print(f'{tag}: results reached: {reached}, cards {cards}, page errors: {len(errors)} {errors[:2]}')


def side_by_side():
    try:
        from PIL import Image
    except ImportError:
        print('Pillow not installed: side-by-side pictures skipped (the single screens are in the folder)')
        return
    for screen in ('home', 'table', 'slap', 'results'):
        a = Image.open(OUT / f'main-{screen}.png')
        b = Image.open(OUT / f'classic-{screen}.png')
        out = Image.new('RGB', (a.width + b.width + 16, max(a.height, b.height)), (255, 255, 255))
        out.paste(a, (0, 0))
        out.paste(b, (a.width + 16, 0))
        out.save(OUT / f'side-{screen}.png')
    print('side-by-side pictures written to', OUT)


def main():
    with sync_playwright() as p:
        run(p, MAIN, 'main')
        run(p, THIS, 'classic')
    side_by_side()


if __name__ == '__main__':
    main()
