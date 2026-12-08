"""Pop-up flash check (CODE.md 9ay.A item 6, 3.3.2): no pop-up plays its entrance again during a game.

One person (profile "Sam") plays a single-player game against three Normal computer players on a phone
(390x844) in the built app (dist/index.html). A fake clock drives time and testbed/bot.js taps Sam's seat.
After every bot step (cards played, trick ends, slaps) this script looks at every pop-up in the page
(each element with data-layer, set by layers.ts) and checks two things:

1. Replay: a pop-up that was on screen at the previous look must not come back as a new element without the
   `seen` class (that is what makes it slide or fade in again, the flash). Pass when there are none.
2. Animation: a pop-up that has been on screen for more than 400 ms must not still run an animation on its
   own box (the SLAP! countdown lives in a child span and is not counted).

It also opens the menu, Stats and Watch while cards fly, so those pop-ups are on screen during trick ends.
A pop-up the random game never shows is reported as "not reached" (rerun to get another game).

Output: a table of pop-up keys (times seen, replays, animations) and a PASS/FAIL line. Screenshots go to
/tmp/flash-*.png when a replay is found.

Usage: npm run build && python3 testbed/flash_check.py
"""
import pathlib
import re
import sys

from playwright.sync_api import sync_playwright
from pwbrowser import SHOTS, launch

ROOT = pathlib.Path(__file__).resolve().parent.parent
APP = (ROOT / 'dist' / 'index.html').as_uri()
BOT = (ROOT / 'testbed' / 'bot.js').read_text(encoding='utf-8')
PLAYERS = 4  # Sam plus three computer players
MAX_STEPS = 3000
TICK_MS = 500

SAMPLE_JS = """(idx) => {
  const prev = window.__flashPrev || new Set();
  const now = new Set();
  const replays = [];
  const animating = [];
  document.querySelectorAll('[data-layer]').forEach((el) => {
    if (el.getClientRects().length === 0) return;
    const key = el.dataset.layer;
    now.add(key);
    if (!el.__flashBorn) {
      el.__flashBorn = performance.now();
      el.__flashSample = idx;
      if (prev.has(key) && !el.classList.contains('seen')) replays.push(key);
    } else if (performance.now() - el.__flashBorn > 400) {
      // getAnimations on the container itself: a finished entrance is not running any more.
      const running = el.getAnimations().filter((a) => a.playState === 'running');
      if (running.length) animating.push(key);
    }
  });
  window.__flashPrev = now;
  return { keys: [...now], replays, animating };
}"""


def new_page(browser):
    ctx = browser.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    page = ctx.new_page()
    page.errors = []
    page.on('pageerror', lambda e: page.errors.append(str(e)))
    page.on('console', lambda m: page.errors.append(m.text) if m.type == 'error' else None)
    page.clock.install()
    page.goto(APP)
    page.wait_for_selector('h1:has-text("Pubby")')
    return ctx, page


def start_game(page):
    page.get_by_role('button', name='Play against the computer').click()
    page.get_by_role('heading', name='Computer players').wait_for()
    if page.get_by_role('button', name='Sam', exact=True).count() == 0:
        page.get_by_label('New profile name').fill('Sam')
        page.get_by_role('button', name='Add', exact=True).click()
    page.get_by_role('button', name='Sam', exact=True).click()
    page.get_by_role('button', name=re.compile(r'Start game')).click()
    page.wait_for_selector('.round-table')


def visible(page, selector):
    return page.evaluate(
        "sel => [...document.querySelectorAll(sel)].filter(e => e.getClientRects().length > 0).length", selector)


def main():
    table = {}
    replays = []
    animating = []
    cards = 0
    opened = {'menu': False, 'stats': False, 'watch': False}
    menu_until = None
    with sync_playwright() as p:
        browser = launch(p, executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx, page = new_page(browser)
        start_game(page)
        page.evaluate(BOT)
        cfg = {'players': PLAYERS, 'rounds': 2, 'manualDeal': False, 'swap': True, 'reshuffle': False,
               'ultimate': False, 'voteYes': True, 'forfeitChance': 0.2, 'jokers': True, 'stayAtEnd': False,
               'holdVotes': False, 'holdTakes': False, 'callerNot': 'Sam'}
        for step in range(MAX_STEPS):
            # Open a pop-up now and then, so it is on screen while cards and trick ends happen.
            # The menu stays open for 12 steps (so it is sampled while cards fly), then closes.
            if step > 15 and not opened['menu'] and visible(page, 'button[aria-label="Menu"]'):
                page.locator('button[aria-label="Menu"]').first.click()
                opened['menu'] = True
                menu_until = step + 12
            if opened['menu'] and menu_until is not None and step == menu_until and visible(page, 'button[aria-label="Close menu"]'):
                page.locator('button[aria-label="Close menu"]').first.click()
                menu_until = None
            if step > 25 and not opened['stats'] and visible(page, 'button[aria-label="Stats"]'):
                page.locator('button[aria-label="Stats"]').first.click()
                opened['stats'] = True
            if step > 40 and not opened['watch'] and visible(page, 'button[aria-label="Watch a hand"]'):
                page.locator('button[aria-label="Watch a hand"]').first.click()
                opened['watch'] = True
            result = page.evaluate(SAMPLE_JS, step)
            for key in result['keys']:
                table[key] = table.get(key, 0) + 1
            if result['replays']:
                replays.append((step, result['replays']))
                if len(replays) == 1:
                    page.screenshot(path=SHOTS + '/flash-replay.png')
            if result['animating']:
                animating.append((step, result['animating']))
            # bot.step returns what it did: "play <card>" for a card, "wait" while something animates.
            acted = page.evaluate('cfg => window.pubbyBot.step(cfg)', cfg)
            page.clock.run_for(TICK_MS)
            if isinstance(acted, str) and acted.startswith('play '):
                cards += 1
            if cards >= 24:  # about six full tricks with three computer players
                break
        browser.close()

    print('\nPop-ups on screen (samples seen):')
    for key in sorted(table):
        print(f'  {key:<16} {table[key]}')
    print(f'\nCards played: {cards}, menu {opened["menu"]}, stats {opened["stats"]}, watch {opened["watch"]}')
    for step, keys in replays[:10]:
        print(f'  replay at step {step}: {", ".join(keys)}')
    for step, keys in animating[:10]:
        print(f'  animating after 400 ms at step {step}: {", ".join(keys)}')

    ok = not replays and not animating
    reached = cards >= 8 and opened['menu']
    if not reached:
        print('not reached in this run: the menu was not opened on a game with 8 cards played (rerun)')
    print('PASS' if ok and reached else ('FAIL' if not ok else 'not reached'))
    sys.exit(0 if ok and reached else 1)


if __name__ == '__main__':
    main()
