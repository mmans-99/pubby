"""Phase 4c slice O2 check: online rooms in the app, through a local relay (CODE.md 9r.7, PROJECT.md 12d).

Each phase starts its own relay (testbed/relay_server.ts: the same RoomCore and
DirectoryCore as the Cloudflare Worker, so the logic is the real one) and runs
the built app (dist/) on phone-sized pages that all point at it with ?server=.

  A  default relay: the mode screens; a host makes a room; it shows, with its
     seats, on other pages' room lists; a wrong passcode is refused; three phones
     join and every lobby shows the same seats; the host removes one, who joins
     again; the invite link opens that room's passcode screen; the host starts
     (the room leaves the list, a late join is refused); four phones play a whole
     game with testbed/bot.js; the host goes home and the room is gone from the list.
  B  --fast-limits relay: wrong passcodes stop with "Too many wrong tries", and
     the right one works once the window has passed.
  C  --fast-idle relay: an empty room leaves the room list by itself.
  D  the relay is stopped in the lobby: the joining phone shows "Connection
     lost" and the host shows "Room closed".

Not checked here: a version mismatch (the relay's version check is a unit test,
tests/server/room.test.ts) and frames over FRAME_MAX (unit test too).

  F  9aq.17: a room that appears while the passcode is typed keeps the typed digits and focus.

Usage: npm run build && python3 testbed/online_check.py [--only a|b|c|d|e|f|g|h|i]   (g: Skip pop-ups, h: hand after a reshuffle; 9ar.1 A and H; i: AI recordings, 9av.C.3; j: random seats online, 9bd.D)
"""

import sys
import functools
import http.server
import os
import pathlib
import queue
import re
import subprocess
import threading
import time

from playwright.sync_api import sync_playwright
from pwbrowser import SHOTS, launch

ROOT = pathlib.Path(__file__).resolve().parent.parent
BOT = (ROOT / 'testbed' / 'bot.js').read_text(encoding='utf-8')
ROOM = 'Test table'
CODE = '4321'
GAME = {'players': 4, 'rounds': 1, 'manualDeal': False, 'swap': False, 'reshuffle': False,
        'ultimate': False, 'voteYes': False, 'forfeitChance': 0.0, 'stayAtEnd': True}
results = []


def check(name, ok, detail=''):
    results.append(bool(ok))
    print(('PASS ' if ok else 'FAIL ') + name + (f' ({detail})' if detail else ''), flush=True)


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def serve(directory):
    handler = functools.partial(Quiet, directory=str(directory))
    httpd = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def wait_for(fn, timeout=20):
    end = time.time() + timeout
    while time.time() < end:
        try:
            if fn():
                return True
        except Exception:
            pass
        time.sleep(0.2)
    return False


def start_relay(*flags):
    """Starts the local relay on a free port and returns (process, its address)."""
    # Own process group: npx starts node as a child, and the whole group must stop with the relay.
    npx = 'npx.cmd' if os.name == 'nt' else 'npx'  # 9bl.G.6: on Windows npx is a .cmd file
    proc = subprocess.Popen([npx, 'tsx', 'testbed/relay_server.ts', '--port', '0', *flags], cwd=ROOT,
                            stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, start_new_session=True)
    lines = queue.Queue()

    def read():
        for line in proc.stdout:
            lines.put(line)

    threading.Thread(target=read, daemon=True).start()
    end = time.time() + 90
    while time.time() < end:
        try:
            line = lines.get(timeout=1)
        except queue.Empty:
            continue
        m = re.search(r'RELAY_READY (\d+)', line)
        if m:
            return proc, f'http://127.0.0.1:{m.group(1)}'
    proc.kill()
    raise SystemExit('the relay did not start')


def stop_relay(proc):
    import os, signal
    if os.name == 'nt':  # Windows has no process groups (os.killpg): end the relay's whole process tree
        subprocess.run(['taskkill', '/T', '/F', '/PID', str(proc.pid)], capture_output=True)
        try:
            proc.wait(10)
        except subprocess.TimeoutExpired:
            proc.kill()
        return
    try:
        os.killpg(proc.pid, signal.SIGTERM)
        proc.wait(10)
    except (subprocess.TimeoutExpired, ProcessLookupError):
        try:
            os.killpg(proc.pid, signal.SIGKILL)
        except ProcessLookupError:
            pass


def new_page(browser, base, server, errors, label, extra=''):
    ctx = browser.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append(f'{label}: {e}'))
    # A refused request (403 for a wrong passcode) is expected; only real errors count.
    page.on('console', lambda m: errors.append(f'{label} console: {m.text}')
            if m.type == 'error' and 'Failed to load resource' not in m.text else None)
    page.goto(f'{base}?server={server}{extra}')
    page.wait_for_selector('text=Multiplayer')
    return page


def open_online(page, as_host, name):
    page.get_by_role('button', name='Multiplayer').click()
    page.get_by_role('button', name='Online').click()
    page.get_by_role('button', name='Host a room' if as_host else 'Join a room').click()
    page.get_by_placeholder('New name').fill(name)
    page.get_by_role('button', name='Go', exact=True).click()


def host_room(page, name, room, code):
    open_online(page, True, name)
    page.wait_for_selector('input[aria-label="Room name"]')
    page.locator('input[aria-label="Room name"]').fill(room)
    page.locator('input[aria-label="Passcode"]').fill(code)
    page.get_by_role('button', name='Make the room').click()
    return wait_for(lambda: page.locator('.room-code').count() == 1, 20)


def watch_list(page, name):
    open_online(page, False, name)
    return wait_for(lambda: page.locator('h1', has_text='Join a room').count() == 1, 10)


def join_room(page, room, code):
    page.locator('.room-item', has_text=room).click()
    page.locator('input[aria-label="Passcode"]').fill(code)
    page.get_by_role('button', name='Join the room').click()


def enter_passcode(page, code):
    page.locator('input[aria-label="Passcode"]').fill(code)
    page.get_by_role('button', name='Join the room').click()


def in_list(page, room):
    return page.locator('.room-item', has_text=room).count() == 1


def step_of(page):
    return page.evaluate('window.pubbyLobby.step()')


def seat_count(page):
    return page.locator('.count').first.inner_text()


def game_progress(page):
    return page.evaluate("() => { const s = window.pubbyNet && window.pubbyNet.session(); return s ? s.log.length : -1; }")


def play_bot_game(pages):
    """testbed/bot.js taps the real screens on every phone until the final standings show on all of them."""
    for p in pages:
        p.evaluate(BOT)
    last_log = None
    last_progress = time.time()
    t0 = time.time()
    while time.time() - t0 < 600:
        for p in pages:
            p.evaluate('cfg => window.pubbyBot.step(cfg)', GAME)
        if all(p.get_by_text('Final standings').count() for p in pages):
            return True
        now_log = pages[0].evaluate("() => { const s = window.pubbyNet && window.pubbyNet.session(); return s ? s.log.length : -1; }")
        if now_log != last_log:
            last_log = now_log
            last_progress = time.time()
        if time.time() - last_progress > 60:
            return False
        time.sleep(0.05)
    return False


def phase_a(browser, base, errors):
    proc, server = start_relay()
    try:
        amy = new_page(browser, base, server, errors, 'Amy')
        ben = new_page(browser, base, server, errors, 'Ben')
        cat = new_page(browser, base, server, errors, 'Cat')
        dan = new_page(browser, base, server, errors, 'Dan')
        eve = new_page(browser, base, server, errors, 'Eve')
        fay = new_page(browser, base, server, errors, 'Fay')

        # 1. The first screen offers Online and Nearby; Online then offers host or join.
        amy.get_by_role('button', name='Multiplayer').click()
        check('mode screen: Online and Nearby', amy.get_by_role('button', name='Online').count() == 1
              and amy.get_by_role('button', name='Nearby').count() == 1)
        amy.get_by_role('button', name='Online').click()
        check('Online: host a room or join a room', amy.get_by_role('button', name='Host a room').count() == 1
              and amy.get_by_role('button', name='Join a room').count() == 1)
        amy.get_by_role('button', name='‹ Back').click()
        amy.get_by_role('button', name='‹ Back').click()
        check('back from Online goes to the main menu', wait_for(lambda: amy.get_by_role('button', name='Multiplayer').count() == 1, 5))

        # 2. The host makes a room with a name and a passcode.
        made = host_room(amy, 'Amy', ROOM, CODE)
        check('host makes a room: lobby shows the passcode', made and amy.locator('.room-code').inner_text() == CODE)
        check('host lobby: Share invite, no Add player', amy.get_by_role('button', name='Share invite').count() == 1
              and amy.get_by_role('button', name='Add player').count() == 0)
        room_id = amy.evaluate('window.pubbyLobby.room()')

        # 3. The room shows on other pages' lists, with the host and the seats.
        check('Ben and Eve see the room in their lists', watch_list(ben, 'Ben') and watch_list(eve, 'Eve')
              and wait_for(lambda: in_list(ben, ROOM) and in_list(eve, ROOM), 8))
        item = eve.locator('.room-item', has_text=ROOM).inner_text()
        check('the room shows the host’s name and 1 / 8', 'Amy' in item and '1 / 8' in item, item.replace('\n', ' | '))

        # 4. A wrong passcode is refused; the right one joins.
        join_room(ben, ROOM, '1111')
        check('wrong passcode: "Wrong passcode." and no join', wait_for(lambda: ben.get_by_text('Wrong passcode.').count() == 1, 10)
              and step_of(ben) == 'room-pass')
        ben.get_by_role('button', name='‹ Back').click()  # back to the room list
        join_room(ben, ROOM, CODE)
        check('right passcode: Ben joins the lobby', wait_for(lambda: step_of(ben) == 'lobby', 20))
        check('host shows 2 / 8 and Ben is listed', wait_for(lambda: seat_count(amy) == '2 / 8', 10))

        # 5. Two more phones join; every lobby shows the same seats.
        join_room(cat, ROOM, CODE) if watch_list(cat, 'Cat') and wait_for(lambda: in_list(cat, ROOM), 8) else None
        check('Cat joins the lobby', wait_for(lambda: step_of(cat) == 'lobby', 20))
        join_room(dan, ROOM, CODE) if watch_list(dan, 'Dan') and wait_for(lambda: in_list(dan, ROOM), 8) else None
        check('Dan joins the lobby', wait_for(lambda: step_of(dan) == 'lobby', 20))
        check('host shows 4 / 8', wait_for(lambda: seat_count(amy) == '4 / 8', 10))
        same = wait_for(lambda: all(p.locator('ol.seats li').count() == 4 for p in (amy, ben, cat, dan)), 10)
        check('every lobby lists the same four players', same)

        # 6. The host removes Cat (two taps: Remove, then Remove?). Cat sees it and joins again.
        amy.get_by_role('button', name='Remove Cat').click()
        amy.get_by_role('button', name='Remove Cat').click()
        check('removed phone sees "The host removed you from the game."',
              wait_for(lambda: cat.get_by_text('The host removed you from the game.').count() == 1, 10))
        check('host shows 3 / 8 after the removal', wait_for(lambda: seat_count(amy) == '3 / 8', 10))
        cat.get_by_role('button', name='Join again').click()
        check('removed phone is back on the room list, not the Nearby screen', wait_for(lambda: step_of(cat) == 'room-list', 8))
        join_room(cat, ROOM, CODE)
        check('Cat joins again with the passcode', wait_for(lambda: step_of(cat) == 'lobby', 20))
        check('host shows 4 / 8 again', wait_for(lambda: seat_count(amy) == '4 / 8', 10))

        # 7. The invite link opens the passcode screen for that room.
        fay.goto(f'{base}?server={server}#room={room_id}')
        fay.wait_for_selector('text=Who’s on this phone?')
        fay.get_by_placeholder('New name').fill('Fay')
        fay.get_by_role('button', name='Go', exact=True).click()
        check('invite link: the room’s passcode screen', wait_for(lambda: fay.get_by_role('button', name='Join the room').count() == 1
              and fay.locator('h2', has_text=ROOM).count() == 1, 10))

        # 8. The host starts: the room leaves the list, and a late join is refused.
        amy.get_by_role('button', name='Start game').click()
        check('Start puts all four phones in the game', wait_for(lambda: all(p.locator('.screen.game').count() == 1 for p in (amy, ben, cat, dan)), 20))
        check('the room leaves the room list', wait_for(lambda: not in_list(eve, ROOM), 8))
        enter_passcode(fay, CODE)
        check('a late join is refused: "That game has already started."',
              wait_for(lambda: fay.get_by_text('That game has already started.').count() == 1, 10))

        # 9. A whole game on four phones.
        played = play_bot_game([amy, ben, cat, dan])
        check('four phones play a whole game to the final standings', played)
        ended = [p.evaluate("() => { const s = window.pubbyNet.session(); return s && s.ended ? JSON.stringify(s.ended.standings) : null; }") for p in (amy, ben, cat, dan)]
        check('every phone shows the same final standings', ended[0] is not None and all(x == ended[0] for x in ended), str(ended)[:200])

        # 10. The host goes home: the room closes for the others and leaves the list.
        amy.get_by_role('button', name='Back to home').click()
        time.sleep(1.5)
        check('joining phones keep the game over screen when the host leaves',
              all(p.get_by_text('Final standings').count() for p in (ben, cat, dan)))
        check('no room is listed after the host goes home', wait_for(lambda: not in_list(eve, ROOM), 8))
        check('no page errors in phase A', not errors, '; '.join(errors[:3]))
        for p in (amy, ben, cat, dan, eve, fay):
            p.context.close()
    finally:
        stop_relay(proc)


def phase_b(browser, base, errors):
    proc, server = start_relay('--fast-limits')
    try:
        amy = new_page(browser, base, server, errors, 'Amy')
        ben = new_page(browser, base, server, errors, 'Ben')
        host_room(amy, 'Amy', 'Limits', '9876')
        watch_list(ben, 'Ben')
        wait_for(lambda: in_list(ben, 'Limits'), 8)
        tries = 0
        blocked = False
        for _ in range(8):
            join_room(ben, 'Limits', '1111') if tries == 0 else enter_passcode(ben, '1111')
            tries += 1
            time.sleep(0.6)  # quick tries: they must fall inside the 10 s window of --fast-limits
            if ben.get_by_text('Too many wrong tries').count() == 1:
                blocked = True
                break
        check(f'wrong passcodes stop with "Too many wrong tries" (after {tries})', blocked)
        enter_passcode(ben, '9876')
        time.sleep(1)
        check('the right passcode is still refused during the wait', ben.get_by_text('Too many wrong tries').count() == 1)
        time.sleep(12)
        enter_passcode(ben, '9876')
        check('after the wait, the right passcode joins', wait_for(lambda: step_of(ben) == 'lobby', 20))
        check('no page errors in phase B', not errors, '; '.join(errors[:3]))
        for p in (amy, ben):
            p.context.close()
    finally:
        stop_relay(proc)


def phase_c(browser, base, errors):
    proc, server = start_relay('--fast-idle')
    try:
        amy = new_page(browser, base, server, errors, 'Amy')
        eve = new_page(browser, base, server, errors, 'Eve')
        host_room(amy, 'Amy', 'Idle table', '1357')
        watch_list(eve, 'Eve')
        check('an empty room is listed', wait_for(lambda: in_list(eve, 'Idle table'), 8))
        check('the empty room leaves the list by itself', wait_for(lambda: not in_list(eve, 'Idle table'), 20))
        for p in (amy, eve):
            p.context.close()
    finally:
        stop_relay(proc)


def phase_d(browser, base, errors):
    proc, server = start_relay()
    amy = ben = None
    try:
        amy = new_page(browser, base, server, errors, 'Amy')
        ben = new_page(browser, base, server, errors, 'Ben')
        host_room(amy, 'Amy', 'Doomed', '2468')
        watch_list(ben, 'Ben')
        wait_for(lambda: in_list(ben, 'Doomed'), 8)
        join_room(ben, 'Doomed', '2468')
        check('before the stop: Ben is in the lobby', wait_for(lambda: step_of(ben) == 'lobby', 20))
    finally:
        stop_relay(proc)
    # Since 2.25 a dropped phone redials first (online.ts, AWAY_MS = 10 minutes) and shows
    # "Reconnecting…" while it does. The 10-minute end is checked only with --long-away.
    check('relay stopped: Ben sees "Reconnecting…"', wait_for(lambda: ben.get_by_text('Reconnecting… your place is kept.').count() == 1, 20))
    check('relay stopped: the host sees "Reconnecting…"', wait_for(lambda: amy.get_by_text('Reconnecting… your room is kept.').count() == 1, 20))
    if '--long-away' in sys.argv:
        check('after 10 minutes: Ben sees "Connection lost"', wait_for(lambda: ben.get_by_text('Connection lost').count() == 1, 11 * 60))
        check('after 10 minutes: the host sees "Room closed"', wait_for(lambda: amy.get_by_text('Room closed').count() == 1, 11 * 60))
    if amy and ben:
        for p in (amy, ben):
            p.context.close()


def log_len(page):
    return page.evaluate("() => { const s = window.pubbyNet && window.pubbyNet.session(); return s ? s.log.length : -1; }")


def bot_steps(pages, n):
    """Run the bot on every page for n steps (a part of a game, not the whole of it)."""
    for p in pages:
        p.evaluate(BOT)
    for _ in range(n):
        for p in pages:
            p.evaluate('cfg => window.pubbyBot.step(cfg)', GAME)
        time.sleep(0.05)


def phase_e(browser, base, errors):
    """9an.7 (Part G): a reload of a joining phone, then of the host. Both come back to the same game."""
    proc, server = start_relay()
    try:
        amy = new_page(browser, base, server, errors, 'Amy')
        ben = new_page(browser, base, server, errors, 'Ben')
        cat = new_page(browser, base, server, errors, 'Cat')
        host_room(amy, 'Amy', 'Reload table', '2468')
        watch_list(ben, 'Ben')
        wait_for(lambda: in_list(ben, 'Reload table'), 8)
        join_room(ben, 'Reload table', '2468')
        check('Ben joins the reload table', wait_for(lambda: step_of(ben) == 'lobby', 20))
        watch_list(cat, 'Cat')
        wait_for(lambda: in_list(cat, 'Reload table'), 8)
        join_room(cat, 'Reload table', '2468')
        check('Cat joins the reload table', wait_for(lambda: step_of(cat) == 'lobby', 20))
        amy.get_by_role('button', name='Start game').click()
        check('the game starts on all three phones', wait_for(lambda: all(p.locator('.screen.game').count() == 1 for p in (amy, ben, cat)), 20))
        bot_steps([amy, ben, cat], 150)
        check('some moves are played before the reload', wait_for(lambda: log_len(amy) >= 12, 60), str(log_len(amy)))
        before = log_len(amy)

        # Ben's page is reloaded: the saved room offers Rejoin, and Ben is back in the same game.
        ben.reload()
        ben.wait_for_selector('text=Your online game is still on', timeout=20000)
        check('a reloaded joining phone offers Rejoin', ben.get_by_role('button', name='Rejoin').count() == 1)
        ben.get_by_role('button', name='Rejoin').click()
        check('Rejoin puts Ben back in the game', wait_for(lambda: ben.locator('.screen.game').count() == 1, 25))
        bot_steps([amy, ben, cat], 30)
        check('after Rejoin, Ben shows the same moves as the host', wait_for(lambda: log_len(ben) == log_len(amy) and log_len(amy) >= before, 25),
              f'ben {log_len(ben)} amy {log_len(amy)} before {before}')

        # The host's page is reloaded: Carry on puts the game back, and the others carry on with it.
        amy.reload()
        amy.wait_for_selector('text=Your online game is still on', timeout=20000)
        check('a reloaded host offers Carry on', amy.get_by_role('button', name='Carry on').count() == 1)
        amy.get_by_role('button', name='Carry on').click()
        check('Carry on puts the host back in the game', wait_for(lambda: amy.locator('.screen.game').count() == 1, 25))
        bot_steps([amy, ben, cat], 40)
        check('after Carry on, all phones show the same moves and the game goes on',
              wait_for(lambda: log_len(amy) > before and log_len(ben) == log_len(amy) and log_len(cat) == log_len(amy), 40),
              f'amy {log_len(amy)} ben {log_len(ben)} cat {log_len(cat)}')
        check('no page errors in phase E', not errors, '; '.join(errors[:3]))
        for p in (amy, ben, cat):
            p.context.close()
    finally:
        stop_relay(proc)


def phase_f(browser, base, errors):
    """9aq.17: a room that appears while the passcode is typed must not wipe the box or drop focus."""
    proc, server = start_relay()
    try:
        amy = new_page(browser, base, server, errors, 'Amy')
        ben = new_page(browser, base, server, errors, 'Ben')
        cat = new_page(browser, base, server, errors, 'Cat')
        host_room(amy, 'Amy', 'Typing table', '5150')
        watch_list(ben, 'Ben')
        wait_for(lambda: in_list(ben, 'Typing table'), 8)
        ben.locator('.room-item', has_text='Typing table').click()
        box = ben.locator('input[aria-label="Passcode"]')
        box.click()
        ben.keyboard.type('51')
        host_room(cat, 'Cat', 'Second table', '1111')  # another room appears: the list pushes to Ben
        time.sleep(1.5)
        ben.keyboard.type('50')
        time.sleep(0.3)
        check('the passcode box keeps every digit typed (5150)', box.input_value() == '5150', repr(box.input_value()))
        focused = ben.evaluate("() => { const a = document.activeElement; return !!a && a.getAttribute('aria-label') === 'Passcode'; }")
        check('the passcode box keeps focus when the room list changes', focused)
        check('the heading still shows the picked room’s name', ben.locator('h2', has_text='Typing table').count() == 1)
        ben.get_by_role('button', name='Join the room').click()
        check('Join works after the list changed', wait_for(lambda: step_of(ben) == 'lobby', 20))
        check('no page errors in phase F', not errors, '; '.join(errors[:3]))
        for p in (amy, ben, cat):
            p.context.close()
    finally:
        stop_relay(proc)


# --- 9ar.6 (Build 1 checks, 2026-11-21): phases G and H ---

COUNT_POPUPS_JS = """() => {
  window.__skipPops = [];
  const look = () => {
    document.querySelectorAll('.popup').forEach((el) => {
      const t = el.textContent.replace(/\\s+/g, ' ').trim().slice(0, 80);
      if (t && !window.__skipPops.includes(t)) window.__skipPops.push(t);
    });
  };
  new MutationObserver(look).observe(document.body, { childList: true, subtree: true });
  look();
}"""


def add_computers(host, n):
    for _ in range(n):
        host.get_by_role('button', name='Add computer player').click()
        time.sleep(0.3)


def tap_popup(page):
    """Tap the pop-up on top, if any. Network pop-ups also close by themselves (3.5 s), so one can go mid-tap."""
    if not page.locator('.popup-overlay').count():
        return False
    try:
        page.locator('.popup-overlay').first.click(timeout=1000)
    except Exception:  # noqa: BLE001 (closed by itself while tapping)
        pass
    return True


def tap_popups(page, limit=30):
    """A person taps each pop-up away (a tap closes it on this phone, PROJECT.md 1 and 9aq item 2)."""
    for _ in range(limit):
        if not tap_popup(page):
            return
        time.sleep(0.2)


def start_online_with_computers(host, guest, pages, computers=6):
    """Host and one person plus computer players (eight seats); the host deals the whole round (auto deal).
    Two people and six computers: both people can go out while computers still play, which Skip needs."""
    watch_list(guest, 'Ben') and wait_for(lambda: in_list(guest, ROOM), 8)
    join_room(guest, ROOM, CODE)
    check('joins: Ben in the lobby', wait_for(lambda: step_of(guest) == 'lobby', 20))
    add_computers(host, computers)
    total = 2 + computers
    check(f'{computers} computer players added: {total} / 8', wait_for(lambda: seat_count(host) == f'{total} / 8', 10))
    host.get_by_role('button', name=re.compile(r'^Start game')).click()
    started = wait_for(lambda: all(p.locator('.screen.game').count() == 1 for p in pages), 20)
    host.evaluate("() => window.pubbyNet.send([{type:'setDealMode',by:'p1',mode:'auto'},{type:'autoDealStart',by:'p1',firstSeat:'p1'},{type:'autoDealAll',by:'p1'}])")
    return started


def page_phase(page):
    return page.evaluate("() => (window.pubbyNet.session() || {}).phase || ''")


def finished_ids(page):
    return page.evaluate("() => ((window.pubbyNet.session() || {}).play || {}).finished || []")


def skip_attempt(browser, base, errors):
    """One game: play the two people until both are out, then tap Skip on the host at once (before the computers
    go out and make pop-ups of their own). Counts the pop-ups on the joining phone from the tap on."""
    proc, server = start_relay()
    try:
        amy = new_page(browser, base, server, errors, 'Amy')
        ben = new_page(browser, base, server, errors, 'Ben')
        host_room(amy, 'Amy', ROOM, CODE)
        started = start_online_with_computers(amy, ben, [amy, ben])
        if not started:
            return 'missed', None, 'did not start'
        for p in (amy, ben):
            p.evaluate(BOT)
        skip = amy.get_by_role('button', name='Skip to end of round', exact=True)
        t0 = time.time()
        state = 'missed'
        while time.time() - t0 < 300:
            if page_phase(amy) in ('results', 'gameOver'):
                break
            fin = finished_ids(amy)
            if 'p1' in fin and 'p2' in fin and page_phase(amy) == 'playing':
                # Both people are out: tap Skip now, and count the pop-ups on the joining phone from here.
                # Skip is refused while any pop-up is up (bots.ts waitingForPerson): clear both phones first.
                tap_popups(amy)
                tap_popups(ben)
                if skip.count() >= 1 and amy.locator('.popup-overlay').count() == 0:
                    ben.evaluate(COUNT_POPUPS_JS)
                    try:
                        skip.first.click(timeout=1000)
                    except Exception:  # noqa: BLE001 (the button went with a redraw; try again)
                        continue
                    # Skip is instant on the host: the round is over at once. If not, it was refused (a phone
                    # was still busy, bots.ts waitingForPerson) and play went on; try again.
                    over = wait_for(lambda: amy.evaluate("() => { const s = window.pubbyNet.session(); return s.phase !== 'playing' || !!(s.play && s.play.over); }"), 2)
                    if over:
                        state = 'skip'
                        break
                    continue
            for p in (amy, ben):
                # A person taps pop-ups away (the bot waits on them, as on a phone), then the bot plays the seat.
                tap_popup(p)
                p.evaluate('cfg => window.pubbyBot.step(cfg)', GAME)
            time.sleep(0.02)
        if state != 'skip':
            return 'missed', None, f'phase {page_phase(amy)}, finished {finished_ids(amy)}'
        check('skip: both people are out while the computers still play', True)
        check('skip: the host taps Skip to end of round', True)
        ended = wait_for(lambda: ben.evaluate("() => { const s = window.pubbyNet.session(); return !s || s.phase !== 'playing' || !!(s.play && s.play.over); }"), 120)
        # The round's last trick waits on the felt until it is tapped (2.34.6); the round-end pop-up comes after.
        for _ in range(40):
            if ben.locator('.final-trick[role="button"]').count():
                try:
                    ben.locator('.final-trick[role="button"]').click(timeout=1000)
                except Exception:  # noqa: BLE001
                    pass
            if ben.evaluate('() => window.__skipPops.length') and not ben.locator('.popup-overlay').count():
                break
            time.sleep(0.25)
        time.sleep(1.0)
        pops = ben.evaluate('() => window.__skipPops')
        check('joining phone gets exactly one pop-up during the skip', ended and len(pops) == 1, str(pops)[:300])
        # The round end is the round-over pop-up, or a SLAP! that ends the round ("Round over.", kept when quiet).
        check('that one pop-up is the round end', len(pops) == 1 and any(w in pops[0] for w in ('Round over', 'Game over', 'wins the round', 'came last')), str(pops)[:300])
        for pg in (amy, ben):
            pg.context.close()
        return 'done', pops, ''
    finally:
        stop_relay(proc)


def phase_g(browser, base, errors):
    """9ar.1 A: Skip to end of round in an online game. The joining phone gets one pop-up, the round end.
    The deal decides whether both people go out before the computers do, so up to six games are tried."""
    for attempt in range(1, 11):
        state, pops, why = skip_attempt(browser, base, errors)
        print(f'  G attempt {attempt}: {state} {why}'.rstrip(), flush=True)
        if state == 'done':
            return
    # The deal decides this state; as in tablet_check and popups_check, a state not reached is reported, not failed.
    # The phone check 9ar.4 item 1 covers it by hand.
    print('  not reached in this run: both people out while computers still play (10 games)', flush=True)


def phase_h(browser, base, errors):
    """9ar.1 H: after a reshuffle, the joining phone's hand on screen equals its session hand (no old hand left)."""
    proc, server = start_relay()
    try:
        amy = new_page(browser, base, server, errors, 'Amy')
        ben = new_page(browser, base, server, errors, 'Ben')
        host_room(amy, 'Amy', ROOM, CODE)
        started = start_online_with_computers(amy, ben, [amy, ben], computers=1)
        check('reshuffle: three seats start on both phones', started)
        at_round_start = wait_for(lambda: all(page_phase(p) == 'reshuffle' for p in (amy, ben)), 40)
        check('reshuffle: both phones reach the round-start step', at_round_start, str([page_phase(p) for p in (amy, ben)]))
        before = labels_on_screen(ben)
        ben.get_by_role('button', name='Deal again? Call a reshuffle vote', exact=True).click()
        tap_popups(amy)
        tap_popups(ben)
        check('reshuffle: the vote shows on Amy’s phone', wait_for(lambda: amy.locator('.vote-card').count() == 1, 10))
        amy.get_by_role('button', name='YES', exact=True).click()
        # Computers vote on their own; wait for the result, voting YES for any person still asked.
        t0 = time.time()
        while time.time() - t0 < 60 and amy.locator('.vote-card').count():
            for p in (amy, ben):
                if p.get_by_role('button', name='YES', exact=True).count():
                    p.get_by_role('button', name='YES', exact=True).click()
                # The computers wait while a pop-up is up on the host (bots.ts waitingForPerson), so tap them away.
                tap_popup(p)
            time.sleep(0.5)
        check('reshuffle: the vote passes and the cards are dealt again', wait_for(lambda: amy.locator('.vote-card').count() == 0, 5))
        tap_popups(amy)
        tap_popups(ben)
        # The new deal runs first (no hand on screen); compare once Ben's hand is drawn again.
        # The dealer deals again (the bot taps the deal screens), then stops once Ben's new hand is drawn.
        for pg in (amy, ben):
            pg.evaluate(BOT)
        for _ in range(240):
            tap_popups(amy)
            tap_popups(ben)
            if labels_on_screen(ben) and hand_on_session(ben):
                break
            if page_phase(amy) == 'dealing':
                for pg in (amy, ben):
                    pg.evaluate('cfg => window.pubbyBot.step(cfg)', GAME)
            time.sleep(0.25)
        session_hand = len(hand_on_session(ben)) > 0
        same = wait_for(lambda: sorted(labels_on_screen(ben)) == sorted(hand_on_session(ben)) and len(hand_on_session(ben)) > 0, 15)
        check('a new hand is dealt after the reshuffle', session_hand and sorted(hand_on_session(ben)) != sorted(before),
              f'phase {page_phase(amy)}, before {before}')
        check('the joining phone’s hand on screen equals its session hand after the reshuffle', same and session_hand,
              f'screen {sorted(labels_on_screen(ben))} session {sorted(hand_on_session(ben))} before {before}')
        check('no page errors in phase H', not errors, '; '.join(errors[:3]))
        for pg in (amy, ben):
            pg.context.close()
    finally:
        stop_relay(proc)


def labels_on_screen(page):
    return page.evaluate("() => [...document.querySelectorAll('.game-hand-slot .hand .card')].map((c) => c.getAttribute('aria-label') || '')")


def hand_on_session(page):
    """Ben's own hand from his session (seat p2): the play hand once play starts, else the deal hand."""
    return page.evaluate("""() => {
      const s = window.pubbyNet.session() || {};
      const R = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };
      const hand = (s.play && s.play.hands && s.play.hands.p2) || (s.hands && s.hands.p2) || [];
      return hand.map((c) => (c.kind === 'joker' ? 'Joker' : `${R[c.rank] ?? c.rank} of ${c.suit}`));
    }""")


def set_recording(page, on):
    """Settings → Sound on the home screen: the AI-tuning switch (CODE.md 9au.1)."""
    page.get_by_role('button', name='Settings', exact=False).first.click()
    switch = page.get_by_label('Record games for AI tuning')
    switch.wait_for()
    if switch.is_checked() != on:
        page.locator('label.toggle', has_text='Record games for AI tuning').click()
        page.wait_for_timeout(300)
    page.keyboard.press('Escape')
    page.get_by_role('button', name='Close').first.click()


def stored_recordings(page):
    """Every game in this phone's pubby-recordings IndexedDB (the recording itself, as stored)."""
    return page.evaluate("""() => new Promise((resolve) => {
      const req = indexedDB.open('pubby-recordings');
      req.onerror = () => resolve(null);
      req.onsuccess = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('games')) { db.close(); resolve([]); return; }
        const all = db.transaction('games', 'readonly').objectStore('games').getAll();
        all.onsuccess = () => { db.close(); resolve(all.result.map((r) => r.rec)); };
        all.onerror = () => { db.close(); resolve(null); };
      };
    })""")


def phase_i(browser, base, errors):
    """9av.C.3 (3.2.4): AI recordings online. The host and the joining phone both have the switch on:
    the lobby shows "Recorded (anonymous)" on both phones; after a whole game the host's stored game is
    the full view and the guest's is the seat view (no hands), and neither file has a player's name."""
    proc, server = start_relay()
    try:
        amy = new_page(browser, base, server, errors, 'Amy')
        ben = new_page(browser, base, server, errors, 'Ben')
        set_recording(amy, True)
        set_recording(ben, True)
        host_room(amy, 'Amy', 'Recording table', '1357')
        watch_list(ben, 'Ben')
        wait_for(lambda: in_list(ben, 'Recording table'), 8)
        join_room(ben, 'Recording table', '1357')
        check('Ben joins the recording table', wait_for(lambda: step_of(ben) == 'lobby', 20))
        check('the lobby shows Recorded (anonymous) on the host', wait_for(lambda: amy.get_by_text('Recorded (anonymous)').count() == 1, 10))
        check('the lobby shows Recorded (anonymous) on the joining phone', wait_for(lambda: ben.get_by_text('Recorded (anonymous)').count() == 1, 10))
        amy.get_by_role('button', name='Start game').click()
        check('the game starts on both phones', wait_for(lambda: amy.locator('.screen.game').count() == 1 and ben.locator('.screen.game').count() == 1, 20))
        check('a whole game is played to the end with the bot', play_bot_game([amy, ben]))
        time.sleep(1)
        host_games = stored_recordings(amy) or []
        guest_games = stored_recordings(ben) or []
        check('the host stores 1 game, the full view, ended', len(host_games) == 1 and host_games[0]['view'] == 'full' and host_games[0]['ended'] is True,
              f'{len(host_games)} games')
        check('the guest stores 1 game, the seat view, with no hands', len(guest_games) == 1 and guest_games[0]['view'] == 'seat' and guest_games[0]['hands'] == [],
              f'{len(guest_games)} games')
        names_in_files = [n for g in host_games + guest_games for n in ('Amy', 'Ben') if n in str(g)]
        check('neither stored game holds a player name', not names_in_files, str(names_in_files))
        check('no page errors in phase I', not errors, '; '.join(errors[:3]))
        for p in (amy, ben):
            p.context.close()
    finally:
        stop_relay(proc)


def phase_j(browser, base, errors):
    """9bd.D (3.8.0): random seats each round, online. Amy hosts, Ben joins, one computer player (3 seats).
    The switch is on before Start; both phones see the same new seating, and the seating line shows read-only on Ben's phone."""
    proc, server = start_relay()
    try:
        amy = new_page(browser, base, server, errors, 'Amy')
        ben = new_page(browser, base, server, errors, 'Ben')
        host_room(amy, 'Amy', 'Seats', '2468')
        watch_list(ben, 'Ben')
        wait_for(lambda: in_list(ben, 'Seats'), 8)
        join_room(ben, 'Seats', '2468')
        check('seats: Ben in the lobby', wait_for(lambda: step_of(ben) == 'lobby', 20))
        add_computers(amy, 1)
        check('seats: 3 seats', wait_for(lambda: seat_count(amy) == '3 / 8', 10))
        amy.locator('label.toggle', has_text='Random seats each round').click()
        check('seats: "each round" on shows the drawn-again line',
              wait_for(lambda: amy.get_by_text('Seats are drawn again every round').count() == 1, 5))
        check('seats: "each game" is off (one switch at a time)',
              amy.locator('label.toggle', has_text='Random seats each game').locator('input').is_checked() is False)
        check('seats: no arrows while seats are drawn', amy.get_by_role('button', name=re.compile(r'^Move .* up')).count() == 0)
        check('seats: Ben sees the setting, read-only', wait_for(lambda: ben.get_by_text('Random seats each round').count() >= 1, 10))
        amy.get_by_role('button', name=re.compile(r'^Start game')).click()
        started = wait_for(lambda: all(p.locator('.screen.game').count() == 1 for p in (amy, ben)), 20)
        check('seats: the game starts on both phones', started)
        logged = "() => ((window.pubbyNet.session() || {}).log || []).filter(e => e.event.type === 'seatsShuffled').length"
        check('seats: round 1 seats drawn on both phones', wait_for(lambda: amy.evaluate(logged) == 1 and ben.evaluate(logged) == 1, 10))
        order = "() => ((window.pubbyNet.session() || {}).order || []).join(',')"
        check('seats: both phones show the same order', amy.evaluate(order) == ben.evaluate(order), f"{amy.evaluate(order)} vs {ben.evaluate(order)}")
        check('no page errors in phase J', not errors, '; '.join(errors[:3]))
        for p in (amy, ben):
            p.context.close()
    finally:
        stop_relay(proc)


def main():
    dist = ROOT / 'dist'
    httpd = serve(dist)
    base = f'http://127.0.0.1:{httpd.server_address[1]}/index.html'
    with sync_playwright() as pw:
        browser = launch(pw, args=['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'])
        errors = []
        only = sys.argv[sys.argv.index('--only') + 1].lower() if '--only' in sys.argv else None
        phases = {'a': phase_a, 'b': phase_b, 'c': phase_c, 'd': lambda b, u, e: phase_d(b, u, []), 'e': phase_e, 'f': phase_f, 'g': phase_g, 'h': phase_h, 'i': phase_i, 'j': phase_j}
        for key, fn in phases.items():
            # g needs the deal to put both people out while computers still play (up to 10 games, can take
            # 20 minutes), so it runs only with --only g (CODE.md 9ar.5).
            if (only is None and key != 'g') or only == key:
                fn(browser, base, errors)
        browser.close()
    httpd.shutdown()
    print(f'\n{sum(results)} of {len(results)} checks passed')
    raise SystemExit(0 if all(results) else 1)


if __name__ == '__main__':
    main()
