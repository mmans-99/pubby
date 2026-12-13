"""Slice B check (CODE.md 9m.9): play against the computer on a phone-sized page. Slice C adds the setup checks.

A person (profile "Sam", the host) plays against 3 computer players (Random style, 9bp.B), at
Fast speed, in the built app (dist/index.html). testbed/bot.js taps the
person's seat on the real screens; the computer players move by themselves.

Checks:
- the setup screen starts a game with the computer players in the other seats;
- the computer players move on their own (the log grows with nobody tapping);
- "thinking…" shows on a seat while a computer player chooses its move;
- no computer move is refused and no page errors happen;
- the game ends, is saved as "vs computer", and only the vs-computer stats
  change (the normal profile history is untouched);
- pausing stops the computer players, and Resume starts them again;
- closing the page mid-game and Carry on continues with the computer players
  (their memory is rebuilt from the public log).

Usage: npm run build && python3 testbed/solo_check.py  (--slice-c runs only the chip checks)
"""
import json
import os
import pathlib
import re
import sys
import time

from playwright.sync_api import sync_playwright
from pwbrowser import SHOTS, launch

ROOT = pathlib.Path(__file__).resolve().parent.parent
APP = os.environ.get('PUBBY_URL') or (ROOT / 'dist' / 'index.html').as_uri()  # PUBBY_URL: serve dist over http (see DEVLOG 3.7.0)
BOT = (ROOT / 'testbed' / 'bot.js').read_text(encoding='utf-8')

checks = []

# Fast mode (CODE.md 9o.1): the page runs on a fake clock, so timers fire only when the
# script advances it. Pass --real-time to watch the game at its normal speed instead.
FAST = '--real-time' not in sys.argv
TICK_MS = 1000
STALL_S = 30  # real seconds without a new log event before a game counts as stuck (9o.2)


def dump_stuck(page, label):
    """Prints what the screen and the saved game say, and saves a screenshot, when a game stops moving."""
    headings = page.locator('h1, h2, h3').all_inner_texts()
    popup = page.locator('.popup-title').all_inner_texts()
    g = stored(page, 'pubby.currentGame') or {}
    sess = g.get('session') or {}
    play = sess.get('play') or {}
    info = {'phase': sess.get('phase'), 'turn': play.get('turn'),
            'pendingFinalTwo': play.get('pendingFinalTwo'), 'vote': sess.get('vote'),
            'takeRequests': sess.get('takeRequests'), 'paused': sess.get('paused')}
    shot = f'{SHOTS}/stuck-{label}.png'
    page.screenshot(path=shot)
    print(f'STUCK at {len(sess.get("log", []))} log events: headings={headings[:4]} popup={popup[:2]} state={info} screenshot={shot}', flush=True)

def check(ok, what):
    checks.append((bool(ok), what))
    print(('PASS ' if ok else 'FAIL ') + what, flush=True)


def stored(page, key):
    raw = page.evaluate('k => localStorage.getItem(k)', key)
    return json.loads(raw) if raw else None


def log_len(page):
    g = stored(page, 'pubby.currentGame')
    return len(g['session']['log']) if g else -1


def advance(page, ms=TICK_MS):
    """Let the game move on by `ms` (fake clock in fast mode; real sleep otherwise)."""
    if FAST:
        page.clock.run_for(ms)
    else:
        page.wait_for_timeout(ms)  # real time, as before


def new_page(browser):
    ctx = browser.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    # 9az.4 (3.7.0): PUBBY_STYLE=people runs every check with the Like people style chosen in Settings.
    if os.environ.get('PUBBY_STYLE'):
        ctx.add_init_script(f"try {{ localStorage.setItem('pubby.ai.style.v1', {json.dumps(os.environ['PUBBY_STYLE'])}); }} catch (e) {{}}")
    page = ctx.new_page()
    page.errors = []
    page.on('pageerror', lambda e: page.errors.append(str(e)))
    page.on('console', lambda m: page.errors.append(m.text) if m.type == 'error' else None)
    if FAST:
        page.clock.install()  # before goto: timers wait until advance() runs them
    page.goto(APP)
    page.wait_for_selector('h1:has-text("Pubby")')
    return ctx, page


def start_solo(page):
    page.get_by_role('button', name='Play against the computer').click()
    page.get_by_role('heading', name='Computer players').wait_for()  # the setup screen is drawn before we look at it
    if page.get_by_label('New profile name').count() and page.get_by_role('button', name='Sam').count() == 0:
        page.get_by_label('New profile name').fill('Sam')
        page.get_by_role('button', name='Add', exact=True).click()
    # 9aw.2 item 5: on the fake clock the new Sam button can need a tick before it is drawn.
    if FAST:
        for _ in range(300):
            if page.get_by_role('button', name='Sam', exact=True).count():
                break
            page.clock.run_for(100)
    page.get_by_role('button', name='Sam', exact=True).click()
    page.get_by_role('button', name='Fast', exact=True).click()
    page.get_by_role('button', name=re.compile(r'Start game · you and 3 computer players')).click()
    page.wait_for_selector('.round-table')


def play_until_over(page, limit_s=600, watch='.think-dots', label='game', rounds=2):
    """Taps the person's seat (bot.js) and watches the computer players. Returns (over, saw, moves); saw is true if `watch` appeared."""
    page.evaluate(BOT)
    cfg = {'players': 4, 'rounds': rounds, 'manualDeal': False, 'swap': True, 'reshuffle': True,
           'ultimate': False, 'voteYes': True, 'forfeitChance': 0.1, 'jokers': True, 'stayAtEnd': True}
    saw_thinking = False
    start_log = log_len(page)
    t0 = time.time()
    last_len, last_grew = log_len(page), time.time()
    while time.time() - t0 < limit_s:
        if page.locator(watch).count():
            saw_thinking = True
        action = page.evaluate('cfg => window.pubbyBot.step(cfg)', cfg)
        if FAST:
            advance(page)  # real mode already passes time through the short waits below
        if action == 'GAME OVER':
            return True, saw_thinking, log_len(page) - start_log
        if log_len(page) != last_len:
            last_len, last_grew = log_len(page), time.time()
        elif time.time() - last_grew > STALL_S:
            dump_stuck(page, label)
            return False, saw_thinking, log_len(page) - start_log
        if action in ('wait', 'stuck'):
            page.wait_for_timeout(20 if FAST else 120)  # 9q.3: shorter real pauses in fast mode
            continue
        page.wait_for_timeout(10 if FAST else 40)
    return False, saw_thinking, log_len(page) - start_log


def open_setup_c(page):
    """Setup screen: profile Sam and Fast speed. Each computer starts on Random style (9bp.B, 4.2.0)."""
    page.get_by_role('button', name='Play against the computer').click()
    page.get_by_role('heading', name='Computer players').wait_for()
    if page.get_by_role('button', name='Sam', exact=True).count() == 0:
        page.get_by_label('New profile name').fill('Sam')
        page.get_by_role('button', name='Add', exact=True).click()
    page.get_by_role('button', name='Sam', exact=True).wait_for()
    page.get_by_role('button', name='Sam', exact=True).click()
    page.get_by_role('button', name='Fast', exact=True).click()


def chips(page):
    """The text of each computer's chip, in seat order."""
    return [t.strip() for t in page.locator('.bot-row button.quick').all_inner_texts()]


def start_game_c(page):
    """Starts the game from the setup screen; returns the saved computer seats (in seat order)."""
    page.get_by_role('button', name=re.compile('Start game')).click()
    page.wait_for_selector('.round-table')
    game = stored(page, 'pubby.currentGame') or {}
    return list(((game.get('bots') or {}).get('seats') or {}).values())


def chip_checks(browser):
    """9bp.I (4.2.0): one chip per computer (Random style, The Schemer, The Speedster, The Wildcard, The Crafty One, Hard)."""
    ctx, page = new_page(browser)
    open_setup_c(page)
    check(chips(page) == ['Random style'] * 3, 'each computer starts on Random style')
    seen = []
    for _ in range(6):
        page.locator('.bot-row button.quick').nth(0).click()
        seen.append(chips(page)[0])
    check(seen == ['The Schemer', 'The Speedster', 'The Wildcard', 'The Crafty One', 'Hard', 'Random style'],
          f'a chip tap goes Random style, The Schemer, The Speedster, The Wildcard, The Crafty One, Hard, Random style ({seen})')
    text = page.locator('body').inner_text()
    # 'Normal' is still the Speed row's label, so the level and style words are checked here, plus the chips above.
    old = [w for w in ('Easy', 'Like people', 'Tortoise') if w in text]
    check(not old, f'the setup screen has no Easy, Like people or Tortoise text ({old})')
    check(not [c for c in chips(page) if c not in ('Random style', 'The Schemer', 'The Speedster', 'The Wildcard', 'The Crafty One', 'Hard')],
          'every computer chip is Random style, a shown style or Hard')
    page.get_by_role('button', name='All Hard', exact=True).click()
    check(chips(page) == ['Hard'] * 3, 'All Hard sets every computer to Hard')
    page.get_by_role('button', name='All random style', exact=True).click()
    check(chips(page) == ['Random style'] * 3, 'All random style sets every computer to Random style')
    page.get_by_role('button', name='All Hard', exact=True).click()
    page.get_by_role('button', name='All random style', exact=True).click()
    ctx.close()

    # Mixed game: seat 1 Hard, seat 2 The Schemer, seat 3 Random style. The saved seats must match, and it finishes.
    ctx, page = new_page(browser)
    open_setup_c(page)
    for _ in range(5):  # Random style -> Schemer -> Speedster -> Wildcard -> Crafty One -> Hard (9bt.D)
        page.locator('.bot-row button.quick').nth(0).click()
    page.locator('.bot-row button.quick').nth(1).click()
    check(chips(page) == ['Hard', 'The Schemer', 'Random style'], f'the mixed chips show Hard, The Schemer, Random style ({chips(page)})')
    vals = start_game_c(page)
    hard = [v for v in vals if v.get('play') is None]
    styled = [v for v in vals if v.get('play') is not None]
    check(len(vals) == 3 and len(hard) == 1 and hard[0].get('style') == 'classic' and hard[0].get('level') == 'hard',
          f'a Hard computer is saved as Hard, classic style, no play ({hard})')
    check(len(styled) == 2 and all(v.get('style') == 'people' for v in styled), 'styled computers are saved as Like people')
    plays = [v.get('play') for v in styled]
    check('schemer' in plays, f'The Schemer chip is saved as play schemer ({plays})')
    check(all(p in ('schemer', 'speedster', 'folder', 'crafty') for p in plays), f'Random style only saves a shown style ({plays})')
    over, _saw, moves = play_until_over(page, label='chips-mixed', rounds=1)
    check(over, f'mixed chips game played to the end ({moves} log events)')
    check(not [e for e in page.errors if 'refused' in e or 'could not decide' in e], 'no refused moves in the mixed chips game')
    ctx.close()

    # All Hard: every computer is classic Hard and the game finishes.
    ctx, page = new_page(browser)
    open_setup_c(page)
    page.get_by_role('button', name='All Hard', exact=True).click()
    vals = start_game_c(page)
    check(len(vals) == 3 and all(v.get('style') == 'classic' and v.get('play') is None and v.get('level') == 'hard' for v in vals),
          f'All Hard saves classic Hard for every computer ({vals})')
    over, _saw, moves = play_until_over(page, label='chips-all-hard', rounds=1)
    check(over, f'All Hard game played to the end ({moves} log events)')
    check(not page.errors, 'no page errors in the All Hard game')
    ctx.close()

    # All random style: every computer is a shown style (never the Tortoise).
    ctx, page = new_page(browser)
    open_setup_c(page)
    page.get_by_role('button', name='All random style', exact=True).click()
    vals = start_game_c(page)
    plays = [v.get('play') for v in vals]
    check(len(vals) == 3 and all(p in ('schemer', 'speedster', 'folder', 'crafty') for p in plays),
          f'All random style saves a shown style for every computer, never the Tortoise ({plays})')
    ctx.close()


def report():
    failed = [w for ok, w in checks if not ok]
    print(f'\n{len(checks) - len(failed)} of {len(checks)} checks pass')
    if failed:
        print('FAILED:', '; '.join(failed))
        sys.exit(1)


def two_player_checks(browser):
    """2.20 (Part B): a 2-player game against one computer player. The computer has seen its
    new hand at once, and nobody plays while the person has not pressed Done on theirs."""
    ctx, page = new_page(browser)
    page.get_by_role('button', name='Play against the computer').click()
    page.get_by_role('heading', name='Computer players').wait_for()
    if page.get_by_label('New profile name').count() and page.get_by_role('button', name='Sam').count() == 0:
        page.get_by_label('New profile name').fill('Sam')
        page.get_by_role('button', name='Add', exact=True).click()
    page.get_by_role('button', name='Sam', exact=True).click()
    page.get_by_role('button', name='Fast', exact=True).click()
    for _ in range(2):  # 3 computer players by default: take two away
        page.get_by_label('One fewer computer player').click()
    page.get_by_role('button', name=re.compile(r'Start game · you and 1 computer player')).click()
    page.wait_for_selector('.round-table')
    page.evaluate(BOT)
    page.evaluate('window.pubbyBotHold = true')  # the person's Done on the new hand waits
    cfg = {'players': 2, 'rounds': 1, 'manualDeal': False, 'swap': True, 'reshuffle': False,
           'ultimate': False, 'voteYes': True, 'forfeitChance': 0.0, 'jokers': True, 'stayAtEnd': True}
    saw_check = False
    played_while_held = False
    computer_seen = False
    first_check = None
    t0 = time.time()
    while time.time() - t0 < 120:
        page.evaluate('cfg => window.pubbyBot.step(cfg)', cfg)
        if FAST:
            advance(page)
        g = stored(page, 'pubby.currentGame')
        sess = g['session'] if g else {}
        if sess.get('phase') == 'cardCheck':
            saw_check = True
            first_check = first_check or time.time()
            computer_seen = computer_seen or 'p2' in sess.get('handSeen', [])
        if first_check and sess.get('phase') == 'playing':
            played_while_held = True
        if first_check and time.time() - first_check > 2.5:
            break
        page.wait_for_timeout(20 if FAST else 120)
    page.evaluate('window.pubbyBotHold = false')
    check(saw_check, 'two-player game: the new-hand step (cardCheck) comes after the swap')
    check(computer_seen, 'the computer player has seen its new hand without waiting for the person')
    check(not played_while_held, 'nobody plays while the person has not pressed Done on their new hand')
    over, _, moves = play_until_over(page, limit_s=600, label='two players', rounds=1)
    check(over, f'two-player game against the computer played to the end ({moves} log events)')
    check(not [e for e in page.errors if 'refused' in e or 'could not decide' in e], 'no refused moves in the two-player game')
    ctx.close()


def main():
    failures = 0
    if '--two-player' in sys.argv:  # only the 2.20 two-player check
        with sync_playwright() as p:
            browser = launch(p, )
            two_player_checks(browser)
            browser.close()
        report()
        return
    if '--slice-c' in sys.argv:  # only the 9bp.I chip checks (the slice B ones take several minutes)
        with sync_playwright() as p:
            browser = launch(p, )
            chip_checks(browser)
            browser.close()
        report()
        return
    with sync_playwright() as p:
        browser = launch(p, )
        ctx, page = new_page(browser)
        start_solo(page)

        game = stored(page, 'pubby.currentGame')
        players = game['session']['players'] if game else []
        check(len(players) == 4 and players[0]['id'] == 'p1' and not players[0].get('computer'),
              'game starts with the person as p1 and 3 computer players')
        check(all(pl.get('computer') for pl in players[1:]), 'the other seats are computer players')
        check(game and game.get('bots', {}).get('me') == 'p1', 'the saved game knows which seat is the person')

        over, saw_thinking, moves = play_until_over(page, label='solo-game-1')
        check(saw_thinking, '"thinking…" showed on a computer player\'s seat')
        check(over, f'game played to the end ({moves} log events after the start)')
        if over:
            check(page.get_by_text('Final standings').count() > 0, 'game over screen shows final standings')
        session = (stored(page, 'pubby.currentGame') or {}).get('session')
        records_now = stored(page, 'pubby.gameRecords') or []
        bot_ids = {pl['id'] for pl in players[1:]}
        # Computer players played cards and made the other moves on their own (the log is public).
        played_by_bots = sum(1 for e in (session or {}).get('log', []) if e.get('event', {}).get('type') == 'cardPlayed' and e['event'].get('player') in bot_ids)
        check(played_by_bots > 0 or over, f'computer players played cards on their own ({played_by_bots} cards)')

        refused = [e for e in page.errors if 'refused' in e or 'could not decide' in e]
        check(not refused, 'no computer move refused or failed to decide')
        check(not page.errors, f'no page errors ({len(page.errors)} seen: {page.errors[:2]})')

        records = stored(page, 'pubby.gameRecords') or []
        check(len(records) == 1 and records[0].get('vsComputer') is True, 'game record saved, marked "vs computer"')
        normal = stored(page, 'pubby.profiles') or {}
        vs = stored(page, 'pubby.profiles.vsComputer') or {}
        check(normal.get('Sam', {}).get('gamesPlayed') == 0, 'normal profile history untouched by the computer game')
        check(vs.get('Sam', {}).get('gamesPlayed') == 1, 'Sam\'s vs-computer stats got the game')
        check(not any(k.startswith('computer:') for k in list(normal) + list(vs)), 'computer players have no profile')
        ctx.close()

        # Second game: pause, check the computer players stop, resume, then close and Carry on.
        ctx, page = new_page(browser)
        start_solo(page)
        page.evaluate(BOT)
        cfg = {'players': 4, 'rounds': 2, 'manualDeal': False, 'swap': False, 'reshuffle': False,
               'ultimate': False, 'voteYes': True, 'forfeitChance': 0.0, 'jokers': True, 'stayAtEnd': True}
        for _ in range(60):
            page.evaluate('cfg => window.pubbyBot.step(cfg)', cfg)
            advance(page, 100)
            if log_len(page) > 40:
                break
        page.get_by_role('button', name='Pause', exact=True).click()
        page.wait_for_selector('.pause-overlay', timeout=5000)
        frozen_at = log_len(page)
        advance(page, 4000)
        check(log_len(page) == frozen_at, 'pausing stops the computer players')
        page.get_by_role('button', name=re.compile('Resume')).click()
        advance(page, 9000)
        check(log_len(page) > frozen_at, 'Resume starts the computer players again')

        advance(page, 500)
        before_close = log_len(page)
        page.reload()
        page.wait_for_selector('h1:has-text("Pubby")')
        # Wait for the button to be drawn (an instant count can run before the home screen settles).
        try:
            page.get_by_role('button', name=re.compile('Carry on game')).first.wait_for(timeout=10000)
        except Exception:
            pass
        check(page.get_by_role('button', name=re.compile('Carry on game')).count() == 1, 'closing mid-game keeps the game (Carry on)')
        page.get_by_role('button', name=re.compile('Carry on game')).click()
        page.wait_for_selector('.round-table')
        page.evaluate(BOT)
        # Carry on: the computer players' memory is rebuilt, so they keep playing.
        resumed_from = log_len(page)
        moved = False
        for _ in range(200):
            action = page.evaluate('cfg => window.pubbyBot.step(cfg)', cfg)
            advance(page, 60)
            if log_len(page) > resumed_from + 5:
                moved = True
                break
            if action == 'GAME OVER':
                break
        check(moved and before_close >= resumed_from, 'after Carry on the computer players keep playing')
        check(not [e for e in page.errors if 'refused' in e or 'could not decide' in e], 'no refused moves after Carry on')
        ctx.close()
        chip_checks(browser)
        two_player_checks(browser)
        browser.close()

    report()


if __name__ == '__main__':
    main()
