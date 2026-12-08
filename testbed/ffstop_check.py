"""Stop fast forward and ☰ with a real finger tap (CODE.md 9am.1 and 9am.3, 2.37.2), and the readout
sheet (?learnlog=1, CODE.md 9aw.3 step 1).

Headless clicks used to land between animations and passed; a finger hit the full-screen animation
layer and failed. This check presses with CDP touch events (touchStart, 120 ms, touchEnd), as a finger does.
Single player, 4 players, on the fake clock (CODE.md 9aw.2, the same as solo_check's fast mode), built app
(dist/index.html).

The person must go out before Fast forward is offered. Rather than hope a random deal gets there in
time, the check plays with bot.js until the person holds a card of the led suit lower than the top card
of that suit in the trick, then rigs the saved game so that card is the person's only card (9aw.2 step 3).
The person then goes out through the real engine.

  - once the person is out, Fast forward is tapped and the banner shows;
  - Stop fast forward, tapped the same way, stops it at once (banner and button gone within 400 ms);
  - during Fast forward, ☰ opens the menu with a touch, and it closes with a touch.
  - (9aw.3 step 1) with ?learnlog=1 the ☰ menu has a "What they think" row that opens the sheet; without
    the flag there is no row.

Usage: node build.mjs && python3 testbed/ffstop_check.py
"""
import json
import pathlib
import re
import sys
import time

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from solo_check import APP, BOT, check, new_page, report, start_solo, stored  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
from pwbrowser import SHOTS, launch

cfg = {'players': 4, 'rounds': 6, 'manualDeal': False, 'swap': False, 'reshuffle': False, 'ultimate': False,
       'voteYes': True, 'forfeitChance': 1.0, 'jokers': True, 'stayAtEnd': False}


def touch(page, cdp, locator, hold_ms=120):
    """A finger: press, hold for hold_ms, lift, at the centre of the first match."""
    # On the fake clock the element may need time to be drawn: move the clock until it has a box (9aw.2).
    box = None
    for _ in range(30):
        if locator.count():
            box = locator.first.bounding_box()
            if box:
                break
        page.clock.run_for(100)
    if box is None:
        check(False, 'the control to tap is on screen (the clock moved 3 s and it never appeared)')
        return
    x, y = box['x'] + box['width'] / 2, box['y'] + box['height'] / 2
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
    page.wait_for_timeout(hold_ms)  # the touch hold is real time; the game does not move during it
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})


def new_game(browser, cfg, limit_s=200):
    """A fresh game (fresh storage) in a new context; returns (ctx, page) once the person is out, else None.
    Real time; outofround_check.py uses it (kept as it was)."""
    ctx = browser.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    page = ctx.new_page()
    page.errors = []
    page.on('pageerror', lambda e: page.errors.append(str(e)))
    page.on('console', lambda m: page.errors.append(m.text) if m.type == 'error' and 'Computer move refused' not in m.text else None)
    page.goto(APP)
    page.wait_for_selector('h1:has-text("Pubby")')
    start_solo(page)
    page.evaluate(BOT)
    ff = page.locator('.hand-actions button:has-text("Fast forward")')
    t0 = time.time()
    while time.time() - t0 < limit_s:
        if ff.count():
            return ctx, page
        page.evaluate('cfg => window.pubbyBot.step(cfg)', cfg)
        page.wait_for_timeout(40)
    ctx.close()
    return None


def low_card_ready(g):
    """The person's turn in a trick with a led suit, holding a card of that suit below the trick's top card."""
    s = g.get('session', {})
    if s.get('phase') != 'playing' or not s.get('play'):
        return None
    p = s['play']
    me = g['bots']['me']
    trick = p['trick']
    led = trick.get('ledSuit')
    if p.get('turn') != me or not led or not trick.get('plays'):
        return None
    tops = [q['card']['rank'] for q in trick['plays'] if q['card'].get('suit') == led]
    if not tops:
        return None
    low = [c for c in p['hands'][me] if c.get('kind') == 'standard' and c['suit'] == led and c['rank'] < max(tops)]
    return low[0] if low else None


def play_to_low_card(page, limit_steps=600):
    """Plays with bot.js (300 ms of fake time per step) until the person can go out with a low card."""
    page.evaluate(BOT)
    for _ in range(limit_steps):
        g = stored(page, 'pubby.currentGame') or {}
        low = low_card_ready(g)
        if low:
            return g, low
        page.evaluate('cfg => window.pubbyBot.step(cfg)', cfg)
        page.clock.run_for(300)
    return None, None


def rig_person_out(page, g, low):
    """Keeps only `low` in the person's hand; the other cards go round-robin to the other seats (9aw.2 step 3)."""
    p = g['session']['play']
    me = g['bots']['me']
    others = [q for q in p['order'] if q != me]
    hands = {k: list(v) for k, v in p['hands'].items()}
    spare = [c for c in hands[me] if c['id'] != low['id']]
    hands[me] = [low]
    for i, c in enumerate(spare):
        q = others[i % len(others)]
        hands[q] = hands[q] + [c]
    p['hands'] = hands
    page.evaluate("v => localStorage.setItem('pubby.currentGame', v)", json.dumps(g))
    page.reload()
    page.wait_for_selector('h1:has-text("Pubby")')
    carry = page.get_by_role('button', name=re.compile('Carry on'))
    if carry.count():
        carry.click()
    page.evaluate(BOT)


def new_rigged_game(browser, limit_steps=40):
    """A fresh game in a new context, with the person rigged to go out; returns (ctx, page) once Fast forward shows, else None."""
    ctx, page = new_page(browser)
    start_solo(page)
    g, low = play_to_low_card(page)
    if not low:
        ctx.close()
        return None
    rig_person_out(page, g, low)
    ff = page.locator('.hand-actions button:has-text("Fast forward")')
    for _ in range(limit_steps):
        if ff.count():
            return ctx, page
        page.evaluate('cfg => window.pubbyBot.step(cfg)', cfg)
        page.clock.run_for(300)
    ctx.close()
    return None


def readout_checks(browser, page):
    """9aw.3 step 1: the row and sheet appear only with ?learnlog=1. Uses the game left on `page`."""
    page.goto(APP + '?learnlog=1')
    page.wait_for_selector('h1:has-text("Pubby")')
    carry = page.get_by_role('button', name=re.compile('Carry on'))
    if carry.count():
        carry.click()
    page.clock.run_for(500)
    page.locator('.menu-btn').click()
    page.clock.run_for(300)
    row = page.locator('[data-learnlog="row"]')
    check(row.count() == 1, '?learnlog=1: the ☰ menu has a "What they think" row')
    row.click()
    page.clock.run_for(300)
    sheet = page.locator('[data-learnlog="sheet"]')
    check(sheet.count() == 1 and 'What they think' in sheet.inner_text(), '?learnlog=1: the row opens the sheet')
    page.screenshot(path=SHOTS + '/learnlog-sheet.png')
    sheet.click()
    page.clock.run_for(300)
    check(page.locator('[data-learnlog="sheet"]').count() == 0, '?learnlog=1: a tap closes the sheet')

    page.goto(APP)  # the same saved game, without the flag
    page.wait_for_selector('h1:has-text("Pubby")')
    carry = page.get_by_role('button', name=re.compile('Carry on'))
    if carry.count():
        carry.click()
    page.clock.run_for(500)
    page.locator('.menu-btn').click()
    page.clock.run_for(300)
    check(page.locator('[data-learnlog="row"]').count() == 0, 'no flag: the ☰ menu has no "What they think" row')
    page.locator('.menu-btn').click()
    page.clock.run_for(300)


def run(browser):
    found = None
    for _ in range(3):
        found = new_rigged_game(browser)
        if found:
            break
    out = found is not None
    check(out, 'the person is out of the round (Fast forward is offered)')
    if out:
        ctx, page = found
        ff = page.locator('.hand-actions button:has-text("Fast forward")')
        cdp = ctx.new_cdp_session(page)
        touch(page, cdp, ff)
        page.clock.run_for(300)
        check(page.locator('.fast-banner').count() > 0, 'a finger tap on Fast forward turns it on (banner shows)')
        stop = page.locator('.game-action-slot button:has-text("Stop fast forward")')
        check(stop.count() > 0, 'the bottom button reads "Stop fast forward"')
        if stop.count():
            touch(page, cdp, stop)
            page.clock.run_for(400)
            check(page.locator('.fast-banner').count() == 0, 'a finger tap on Stop fast forward stops it within 400 ms')
            check(page.locator('.game-action-slot button:has-text("Stop fast forward")').count() == 0, 'the button goes back to Fast forward / Skip')
        # ☰ while Fast forward is on: a finger opens the menu and closes it.
        ff2 = page.locator('.hand-actions button:has-text("Fast forward")')
        if ff2.count():
            touch(page, cdp, ff2)
            page.clock.run_for(200)
        menu = page.locator('.menu-btn')
        touch(page, cdp, menu)
        page.clock.run_for(300)
        check(page.locator('.menu-layer').count() > 0, '☰ opens the menu with a finger while the computer players play')
        page.screenshot(path=SHOTS + '/ffstop-menu.png')
        touch(page, cdp, page.locator('.menu-btn'))
        page.clock.run_for(300)
        check(page.locator('.menu-layer').count() == 0, 'a finger tap on ☰ closes the menu')
        check(not page.errors, f'no page errors ({page.errors[:2]})')
        readout_checks(browser, page)
        check(not page.errors, f'no page errors after the readout checks ({page.errors[:2]})')
        ctx.close()


def main():
    with sync_playwright() as p:
        browser = launch(p, )
        run(browser)
        browser.close()
    report()


if __name__ == '__main__':
    main()
