"""AI-tuning recordings, browser check (CODE.md 9au.5 and 9av.C.2, 3.2.4). Usage: npm run build && python3 testbed/record_check.py

Covers, in the built app (dist/index.html), on a phone-sized page:
- Settings → Sound has "Record games for AI tuning", off by default;
- turning it on shows a protection line ("Protected from automatic clean-up" or "Not protected: share often");
- Past games shows the "AI recordings" row, empty at first;
- a single-player game against computers is NOT recorded (the row stays empty), even with the switch on;
- a one-phone game with two people (the bot plays it to the end): the setup screen shows the
  "Recorded (anonymous)" chip; Past games shows 1 game; Share gives a JSON file that
  `npm run recordings` checks OK (replay included); Delete (two taps) empties the row;
- with the switch off, the chip is gone and a second two-person game is not recorded.

Not covered here: computer seats in a pass-and-play game (the one-phone setup cannot add computer
players yet; PROJECT.md 12c, "one phone, people and computer players", is a later build). The
two-phone recording is in online_check.py.
"""
import json
import pathlib
import subprocess
import sys
import tempfile

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from solo_check import BOT, check, report, start_solo  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parent.parent
APP = (ROOT / 'dist' / 'index.html').as_uri()
APP_ONEPHONE = APP + '?onephone=1'  # shows the one-phone "New game" button (playthrough.py does the same)
TICK_MS = 1000
# A one-round game with two people, the bot playing both seats in turn (playthrough.py's settings).
ONE_ROUND = {'players': 2, 'rounds': 1, 'manualDeal': False, 'swap': True, 'reshuffle': False,
             'ultimate': False, 'voteYes': True, 'forfeitChance': 0.2, 'anyForfeitChance': 0.01, 'jokers': True}
# Captures the share sheet's file so the checker can read it (the browser's share sheet is not used).
SHARE_STUB = """
  window.__shared = null;
  Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true });
  Object.defineProperty(navigator, 'share', { configurable: true, value: async (data) => {
    window.__shared = await data.files[0].text();
    window.__sharedName = data.files[0].name;
  } });
"""


def open_sound(page):
    page.get_by_role('button', name='Sound', exact=False).first.click()
    page.get_by_text('Record games for AI tuning').wait_for()


def run(browser):
    ctx = browser.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    page = ctx.new_page()
    page.errors = []
    page.on('pageerror', lambda e: page.errors.append(str(e)))
    page.goto(APP)
    page.wait_for_selector('h1:has-text("Pubby")')

    open_sound(page)
    switch = page.get_by_label('Record games for AI tuning')
    check(switch.count() == 1 and not switch.is_checked(), 'the switch is there and off by default')
    check(page.get_by_text('Stays on this phone until you share it.').count() == 1, 'the note under the switch says it stays on the phone')
    page.locator('label.toggle', has_text='Record games for AI tuning').click()
    page.wait_for_timeout(400)
    check(
        page.get_by_text('Protected from automatic clean-up').count() + page.get_by_text('Not protected: share often').count() >= 1,
        'after turning it on, the protection line shows',
    )
    page.keyboard.press('Escape')
    page.get_by_role('button', name='Close').first.click()

    page.get_by_role('button', name='Past games').first.click()
    page.get_by_role('heading', name='AI recordings').wait_for()
    check(page.get_by_text('No games recorded yet').count() == 1, 'Past games: the AI recordings row starts empty')
    page.get_by_role('button', name='‹ Back').first.click()
    page.wait_for_selector('h1:has-text("Pubby")')

    # A single player against computers: not recorded, even with the switch on.
    start_solo(page)
    page.evaluate(BOT)
    page.wait_for_timeout(2000)
    page.get_by_role('button', name='Menu').click()
    page.get_by_role('button', name='Home (game is kept)').click()
    page.get_by_role('button', name='Past games').first.click()
    page.get_by_role('heading', name='AI recordings').wait_for()
    check(page.get_by_text('No games recorded yet').count() == 1, 'a single-player game is not recorded')
    check(not page.errors, f'no page errors ({page.errors[:2]})')
    ctx.close()


def set_switch(page, on):
    open_sound(page)
    switch = page.get_by_label('Record games for AI tuning')
    if switch.is_checked() != on:
        page.locator('label.toggle', has_text='Record games for AI tuning').click()
        page.wait_for_timeout(300)
    page.keyboard.press('Escape')
    page.get_by_role('button', name='Close').first.click()


def play_two_people(page, names=('Amy', 'Ben')):
    """New one-phone game with two people, started and played to the end by the bot. Returns (finished, chip seen on setup)."""
    page.get_by_role('button', name='New game').click()
    for name in names:
        chip = page.get_by_role('button', name=f'+ {name}')
        if chip.count():
            chip.click()
        else:
            page.get_by_label('New player name').fill(name)
            page.get_by_role('button', name='Add', exact=True).click()
    chip_seen = page.get_by_text('Recorded (anonymous)').count() == 1
    page.get_by_role('button', name='Start game · 2 players').click()
    page.evaluate(BOT)
    for _ in range(4000):
        action = page.evaluate('cfg => window.pubbyBot.step(cfg)', ONE_ROUND)
        page.clock.run_for(TICK_MS)
        if action == 'GAME OVER':
            return True, chip_seen  # the bot has pressed Back to home
        page.wait_for_timeout(10)
    return False, chip_seen


def pass_and_play(browser):
    ctx = browser.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    page = ctx.new_page()
    page.errors = []
    page.on('pageerror', lambda e: page.errors.append(str(e)))
    page.clock.install()  # before goto: the bot advances the page's clock (as playthrough.py)
    page.add_init_script(SHARE_STUB)
    page.goto(APP_ONEPHONE)
    page.wait_for_selector('h1:has-text("Pubby")')

    set_switch(page, True)
    finished, chip = play_two_people(page)
    check(chip, 'pass-and-play setup shows the Recorded (anonymous) chip')
    check(finished, 'a two-person one-phone game is played to the end')
    page.get_by_role('button', name='Past games').first.click()
    page.get_by_role('heading', name='AI recordings').wait_for()
    check(page.get_by_text('1 game recorded').count() == 1, 'Past games: 1 game recorded after the two-person game')

    page.get_by_role('button', name='Share recordings').click()
    page.get_by_role('button', name='Tap again to share').click()
    page.wait_for_timeout(800)
    text = page.evaluate('window.__shared')
    check(bool(text), 'share makes a JSON file')
    if text:
        with tempfile.NamedTemporaryFile('w', suffix='.json', delete=False) as f:
            f.write(text)
            path = f.name
        out = subprocess.run(['npm', 'run', '-s', 'recordings', '--', path], cwd=ROOT, capture_output=True, text=True)
        last = out.stdout.strip().splitlines()[-1:] or ['']
        check(out.returncode == 0 and 'All games OK' in out.stdout, f'the shared file passes the checker ({last[0]})')
        check(page.get_by_text('Last shared:').count() == 1, 'Last shared line shows after sharing')
    page.get_by_role('button', name='Delete recordings').click()
    page.get_by_role('button', name='Tap again to delete').click()
    page.wait_for_timeout(400)
    check(page.get_by_text('No games recorded yet').count() == 1, 'Delete (two taps) empties the AI recordings row')

    # Switch off (from home): no chip on the setup screen, and the next two-person game is not recorded.
    page.get_by_role('button', name='‹ Back').first.click()
    page.wait_for_selector('h1:has-text("Pubby")')
    set_switch(page, False)
    finished, chip = play_two_people(page)
    check(not chip, 'with the switch off, no chip on the setup screen')
    check(finished, 'the second two-person game is played to the end')
    page.get_by_role('button', name='Past games').first.click()
    page.get_by_role('heading', name='AI recordings').wait_for()
    check(page.get_by_text('No games recorded yet').count() == 1, 'with the switch off, the game is not recorded')
    check(not page.errors, f'no page errors in the pass-and-play part ({page.errors[:2]})')
    ctx.close()


with sync_playwright() as p:
    browser = p.chromium.launch()
    try:
        run(browser)
        pass_and_play(browser)
    finally:
        browser.close()
report()
