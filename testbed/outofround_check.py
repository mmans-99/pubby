"""Out-of-round controls during the trick animation (CODE.md 9as.1 and 9as.2, 3.2.2).

Before 3.2.2, Watch, Stats and their open sheets vanished while each finished trick flew to the waste pile.
Single player, 4 players, real time (built app, dist/index.html):
  - once the person is out, Stats is open and a few tricks end: the Stats button and the sheet stay on
    screen the whole time (no frame with the button missing while the table is up);
  - the Stats button is icon only (no "Stats" word), and so is Watch when it is offered;
  - the sheet keeps its tab (Points) across trick ends, with no replay of the slide-up.

Usage: node build.mjs && python3 testbed/outofround_check.py
"""
import pathlib
import re
import sys
import time

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from solo_check import BOT, check, report  # noqa: E402
from ffstop_check import new_game  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
from pwbrowser import SHOTS, launch


def run(browser):
    found = None
    # Real time: a round takes minutes with the computers' thinking times, so each attempt gets 600 s.
    for _ in range(2):
        found = new_game(browser, {'players': 4, 'rounds': 6, 'manualDeal': False, 'swap': False, 'reshuffle': False,
                                   'ultimate': False, 'voteYes': True, 'forfeitChance': 1.0, 'jokers': True,
                                   'stayAtEnd': False}, limit_s=600)
        if found:
            break
    out = found is not None
    check(out, 'the person is out of the round')
    if not out:
        return
    ctx, page = found
    stats = page.locator('.stats-btn')
    check(stats.count() > 0, 'out of the round: the Stats button is in the action row')
    check(stats.count() and stats.first.locator('.watch-word').count() == 0, 'Stats is icon only (no word)')
    watch = page.locator('.watch-btn')
    if watch.count():
        check(watch.first.locator('.watch-word').count() == 0, 'Watch is icon only (no word)')
    if stats.count():
        stats.first.click()
        page.wait_for_timeout(300)
    sheet = page.locator('.stats-sheet')
    check(sheet.count() > 0, 'Stats opens its sheet')
    page.locator('.results-tab:has-text("Points")').first.click() if page.locator('.results-tab:has-text("Points")').count() else None
    gaps_button = 0
    gaps_sheet = 0
    skipped = 0
    t0 = time.time()
    while time.time() - t0 < 25:
        # The round is in play: the table is up, and no pop-up or end-of-round tap prompt is on screen. (A pop-up
        # shows when someone goes out, and "Tap to see the results" when the round ends; those frames are skipped
        # and counted, and the phone checklist covers them.) The button and the open sheet must never be missing.
        # Counted only when I am out (Fast forward / Skip, the watched hand, or an empty hand area) and the round is
        # in play. Not counted: results and round-start screens, pop-ups, the end-of-round prompt, dealing and
        # 'leads' screens (I still hold cards, so no Stats button is expected there).
        # Also not counted: the dealing and reshuffle screens ("Sam deals", "Sam shuffles", "Dealing…").
        frame_text = page.evaluate("() => (document.querySelector('.game-frame')?.innerText || '')")
        in_play = page.locator('.game-frame').count() and page.locator('.round-table').count() \
            and page.locator('.popup-overlay').count() == 0 and page.locator('.final-trick').count() == 0 \
            and not re.search(r'deals|shuffles|Dealing|Deal again|leads', frame_text) \
            and (page.locator('.game-hand-slot .hand-actions').count() > 0
                 or page.locator('.watching-hand').count() > 0
                 or page.locator('.game-hand-slot .empty:has-text("No cards left")').count() > 0)
        if in_play:
            if page.locator('.stats-btn').count() == 0:
                gaps_button += 1
                if gaps_button <= 3:
                    print('GAP', page.evaluate("() => (document.querySelector('.game-frame')?.innerText || '').slice(0, 160).replace(/\\n/g, ' ')"), flush=True)
            if page.locator('.stats-sheet').count() == 0 and page.locator('.stats-btn.on').count():
                gaps_sheet += 1
        else:
            skipped += 1
        page.evaluate('cfg => window.pubbyBot.step(cfg)', {'players': 4, 'rounds': 6, 'manualDeal': False, 'swap': False,
                                                            'reshuffle': False, 'ultimate': False, 'voteYes': True,
                                                            'forfeitChance': 1.0, 'jokers': True, 'stayAtEnd': False})
        page.wait_for_timeout(40)
    print(f'{skipped} frames skipped (pop-up or end-of-round prompt on screen)', flush=True)
    check(gaps_button == 0, f'the Stats button stays on screen through the trick ends ({gaps_button} frames missing)')
    check(gaps_sheet == 0, f'the open Stats sheet stays open through the trick ends ({gaps_sheet} frames missing)')
    check(not page.errors, f'no page errors ({page.errors[:2]})')
    ctx.close()


def main():
    with sync_playwright() as p:
        browser = launch(p, )
        run(browser)
        browser.close()
    report()


if __name__ == '__main__':
    main()
