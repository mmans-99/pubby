"""AI-tuning recordings, browser check (CODE.md 9au.5, 3.2.3). Usage: npm run build && python3 testbed/record_check.py

Covers, in the built app (dist/index.html), on a phone-sized page:
- Settings → Sound has "Record games for AI tuning", off by default;
- turning it on shows a protection line ("Protected from automatic clean-up" or "Not protected: share often");
- Past games shows the "AI recordings" row, empty at first;
- a single-player game against computers is NOT recorded (the row stays empty), even with the switch on.

Not covered yet (needs a pass-and-play or two-phone game driven by the bot): the two-person recording,
the share download, and the delete. Those are listed in DEVLOG.md as still to do.
"""
import pathlib
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from solo_check import BOT, check, report, start_solo  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parent.parent
APP = (ROOT / 'dist' / 'index.html').as_uri()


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


with sync_playwright() as p:
    browser = p.chromium.launch()
    try:
        run(browser)
    finally:
        browser.close()
report()
