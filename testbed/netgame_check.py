"""Phase 4 slice 2 check: whole games over the network on several phone-sized pages.

Each game: one page hosts, the others join through the lobby (codes passed
straight from the on-screen QR element to the other page, as lobby_check.py
does after its camera tests). The host starts, then testbed/bot.js taps through
the real screens on every page at once: each phone only acts for its own
player and waits otherwise.

Checks: every phone enters the game; each phone's copy of the game only ever
holds its own cards (other hands, the deck, the waste pile and the hidden
decks are blank); every phone shows the same seats and card counts as the
host; only the dealer's phone can deal; pop-ups (SLAP! and the others) show on
phones that didn't make the move; moves for another player, out of turn, or
from a phone that isn't connected are refused with a message; the game ends
on every phone with the same standings and is saved on every phone (to that
phone's own profile only); leaving and closing mid-game; no page errors.

Usage: npm run build && python3 testbed/netgame_check.py
"""
import functools
import http.server
import json
import pathlib
import re
import threading
import time

from playwright.sync_api import sync_playwright
from pwbrowser import SHOTS, launch

ROOT = pathlib.Path(__file__).resolve().parent.parent
BOT = (ROOT / 'testbed' / 'bot.js').read_text(encoding='utf-8')
NAMES = ['Amy', 'Ben', 'Cat', 'Dan', 'Eve', 'Fay', 'Gus', 'Hal']
results = []

GAMES = [
    {'players': 2, 'rounds': 2, 'manualDeal': True, 'swap': True, 'reshuffle': False, 'ultimate': False, 'voteYes': False, 'forfeitChance': 0.3, 'stayAtEnd': True},
    {'players': 3, 'rounds': 1, 'manualDeal': False, 'swap': True, 'reshuffle': False, 'ultimate': False, 'voteYes': True, 'forfeitChance': 0.0, 'stayAtEnd': True},
    {'players': 5, 'rounds': 1, 'manualDeal': True, 'swap': False, 'reshuffle': False, 'ultimate': False, 'voteYes': False, 'forfeitChance': 0.2, 'stayAtEnd': True},
]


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


def open_lobby(page, as_host, name):
    page.get_by_role('button', name='Multiplayer').click()
    page.get_by_role('button', name='Nearby').click()  # 2.18: Online or Nearby first
    page.get_by_role('button', name='Host a game' if as_host else 'Join a game').click()
    page.get_by_placeholder('New name').fill(name)
    page.get_by_role('button', name='Go', exact=True).click()


def add(host, joiner):
    host.get_by_role('button', name='Add player').click()
    host.wait_for_selector('.qr')
    code1 = host.locator('.qr').get_attribute('data-code')
    joiner.evaluate('t => window.pubbyLobby.scan(t)', code1)
    joiner.wait_for_selector('.qr', timeout=15000)
    code2 = joiner.locator('.qr').get_attribute('data-code')
    host.get_by_role('button', name='Scan their code').click()
    host.evaluate('t => window.pubbyLobby.scan(t)', code2)
    ok = wait_for(lambda: joiner.evaluate('window.pubbyLobby.step()') == 'lobby', 20)
    return ok


def new_page(browser, base, errors, label):
    ctx = browser.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append(f'{label}: {e}'))
    page.on('console', lambda m: errors.append(f'{label} console: {m.text}') if m.type == 'error' else None)
    page.goto(base)
    page.wait_for_selector('text=Multiplayer')
    return page


# Real card ids (not blank) this page's copy holds anywhere, minus its own hand.
LEAKS_JS = """() => {
  const s = window.pubbyNet.session(); const info = window.pubbyNet.info();
  if (!s || !info) return null;
  const me = info.me; const out = [];
  const real = (cards) => (cards || []).filter((c) => !c.id.startsWith('hidden-')).map((c) => c.id);
  const mine = new Set([...(s.hands[me] || []), ...((s.play && s.play.hands[me]) || []), ...((s.deal && s.deal.hands[me]) || [])].map((c) => c.id));
  const all = [];
  for (const p of s.order) { all.push(...real(s.hands[p])); if (s.play) all.push(...real(s.play.hands[p])); if (s.deal) all.push(...real(s.deal.hands[p])); }
  for (const d of Object.values(s.hiddenDecks || {})) all.push(...real(d));
  if (s.deal) { all.push(...real(s.deal.remaining)); for (const d of Object.values(s.deal.hiddenDecks || {})) all.push(...real(d)); }
  if (s.play) all.push(...real(s.play.wastePile));
  for (const id of all) if (!mine.has(id)) out.push(id);
  return out;
}"""

SNAP_JS = """() => {
  const s = window.pubbyNet.session();
  if (!s) return null;
  const count = (p) => s.play ? (s.play.hands[p] || []).length : s.deal ? (s.deal.hands[p] || []).length : (s.hands[p] || []).length;
  return { phase: s.phase, round: s.round, turn: s.play ? s.play.turn : null, counts: s.order.map(count), log: s.log.length,
    ended: s.ended ? s.ended.standings : null, scores: s.order.map((p) => s.scores[p] || 0) };
}"""

POPUP_WATCH_JS = """() => {
  window.__pops = window.__pops || { slap: 0, other: 0, haha: 0, last: 0 };
  window.__slapFirst = 0;
  new MutationObserver(() => {
    for (const el of document.querySelectorAll('.popup:not([data-counted])')) {
      el.setAttribute('data-counted', '1');
      // 9bw.V (5.2.1): a round-ending slap's pop-up is last place (it has the round-end box), not a SLAP! pop-up.
      if (el.querySelector('.round-end-box')) { window.__pops.last++; continue; }
      // 9ap.G (2.38.2): a pop-up's first draw has no 'seen' class (game.ts shownPopups), so this counts each SLAP! once.
      if (el.classList.contains('slap') && !el.classList.contains('haha') && !el.classList.contains('seen')) window.__slapFirst++;
      if (el.classList.contains('haha')) window.__pops.haha++;
      else if (el.classList.contains('slap')) window.__pops.slap++;
      else window.__pops.other++;
    }
  }).observe(document.body, { childList: true, subtree: true });
}"""


def setup(browser, base, n, errors):
    pages = [new_page(browser, base, errors, NAMES[i]) for i in range(n)]
    open_lobby(pages[0], True, NAMES[0])
    joined = True
    for i in range(1, n):
        open_lobby(pages[i], False, NAMES[i])
        joined = add(pages[0], pages[i]) and joined
    return pages, joined


def adding_seen(pages):
    """2.4: while the host adds a player, the phones already in see it (then back to setting up)."""
    if len(pages) < 3:
        return None
    a = pages[1].get_by_text(f'{NAMES[0]} is setting up the game').count() == 1
    return a


def play(cfg, browser, base):
    n = cfg['players']
    errors = []
    pages = [new_page(browser, base, errors, NAMES[i]) for i in range(n)]
    open_lobby(pages[0], True, NAMES[0])
    joined = True
    adding_line = []
    for i in range(1, n):
        open_lobby(pages[i], False, NAMES[i])
        if i >= 2:
            pages[0].get_by_role('button', name='Add player').click()
            adding_line.append(wait_for(lambda: pages[1].get_by_text(f'{NAMES[0]} is adding a player…').count() == 1, 5))
            pages[0].get_by_role('button', name='‹ Back').click()
            adding_line.append(wait_for(lambda: pages[1].get_by_text(f'{NAMES[0]} is setting up the game').count() == 1, 5))
        joined = add(pages[0], pages[i]) and joined
    check(f'{n} players: every phone joined the lobby', joined)
    if n >= 3:
        check(f'{n} players: other phones see "is adding a player…", then "is setting up the game"', all(adding_line), str(adding_line))
    for p in pages:
        p.evaluate(POPUP_WATCH_JS)
    pages[0].get_by_role('button', name='Start').click()
    in_game = wait_for(lambda: all(p.locator('.screen.game').count() == 1 for p in pages), 15)
    check(f'{n} players: Start puts every phone in the game', in_game)
    shuffles = [p.locator('.deck.shuffling').count() for p in pages]
    check(f'{n} players: the shuffle shows on every phone at the start', all(x == 1 for x in shuffles), str(shuffles))
    # Your own seat is the gold pill at the bottom (table.ts: class me-pill); it can read a status line instead of "You".
    SEAT_JS = "() => { const e = document.querySelector('.round-table .table-seat.me-pill'); return e && e.getAttribute('data-seat'); }"
    wait_for(lambda: all(p.evaluate(SEAT_JS) for p in pages), 5)
    me_seats = [p.evaluate(SEAT_JS) for p in pages]
    check(f'{n} players: round table on every phone, own seat at the bottom', me_seats == [f'p{k + 1}' for k in range(n)], str(me_seats))
    # Reactions: a joining phone laughs, the host sends a catch-phrase; every other phone shows them from the sender's seat.
    pages[1].get_by_role('button', name='Open reactions').click()
    pages[1].get_by_role('button', name='Laugh').click()
    got = wait_for(lambda: all(p.evaluate("n => [...document.querySelectorAll('.float-react')].some((e) => e.textContent.includes(n))", NAMES[1]) for k, p in enumerate(pages) if k != 1), 3)
    check(f'{n} players: a reaction shows on every other phone with the sender\'s name', got)
    check(f'{n} players: the sender sees its own reaction once (not echoed back)', pages[1].locator('.float-react').count() == 0 and pages[1].locator('.float-emoji').count() >= 1)
    pages[0].get_by_role('button', name='Open reactions').click()
    pages[0].locator('.phrase-chip').first.click()
    got2 = wait_for(lambda: all(p.evaluate("n => [...document.querySelectorAll('.float-react')].some((e) => e.textContent.includes(n))", NAMES[0]) for p in pages[1:]), 3)
    check(f'{n} players: the host\'s catch-phrase shows on every other phone', got2)
    for p in pages[:2]:
        p.get_by_role('button', name='Put reactions away').click()
    infos = [p.evaluate('window.pubbyNet.info()') for p in pages]
    check(f'{n} players: each phone plays its own seat (host p1)',
          [i and i['me'] for i in infos] == [f'p{k + 1}' for k in range(n)] and infos[0]['role'] == 'host'
          and all(i['role'] == 'join' for i in infos[1:]), json.dumps(infos))

    # Only the dealer's phone can deal (round 1: the host).
    time.sleep(2)
    sel = '[aria-label^="First card to"], [aria-label^="Deal a card to"]'
    watcher_taps = sum(p.locator(sel).count() for p in pages[1:])
    dealer_taps = pages[0].locator(sel).count()
    check(f'{n} players: only the dealer can deal', dealer_taps == n and watcher_taps == 0, f'dealer {dealer_taps}, others {watcher_taps}')
    check(f'{n} players: other phones see "X is dealing"', all(p.get_by_text(f'{NAMES[0]} is dealing').count() for p in pages[1:]))

    # A forged move (another player's) and a move by a phone for itself out of turn are refused.
    forged = pages[1].evaluate("window.pubbyNet.send([{ type: 'autoDealStart', by: 'p1', firstSeat: 'p1' }])")
    time.sleep(0.6)
    t1 = pages[1].locator('.toast').all_inner_texts()
    check(f'{n} players: a move for another player is refused', forged and any('own player' in t for t in t1), str(t1))
    pages[1].evaluate("window.pubbyNet.send([{ type: 'autoDealStart', by: 'p2', firstSeat: 'p1' }])")
    time.sleep(0.6)
    t2 = pages[1].locator('.toast').all_inner_texts()
    check(f'{n} players: dealing from a phone that isn\'t the dealer is refused', any('dealer' in t for t in t2), str(t2))

    for p in pages:
        p.evaluate(BOT)
    # 2.20 holds (Parts B and C): phone 2 keeps its new hand (no Done) for a while, and later
    # does not tap "I'm ready" on the results screen (2-player games have a second round).
    swap_hold_on = bool(cfg['swap'])
    ready_hold_on = cfg['rounds'] > 1
    if swap_hold_on:
        pages[1].evaluate('window.pubbyBotHold = true')
    if ready_hold_on:
        pages[1].evaluate('window.pubbyBotHoldReady = true')
    hold_swap_at = None
    hold_ready_at = None
    saw_card_check = False
    held_playing = False
    saw_waiting = False
    gate_disabled = False
    gate_text_ok = False
    diag = []
    leaks = []
    mismatch = []
    turns_by = set()
    t0 = time.time()
    last_progress = time.time()
    last_log = -1
    done = False
    acts = {}
    host_lines = set()
    shots = set()
    shot_dir = pathlib.Path(SHOTS + '/pubby-net-shots')
    shot_dir.mkdir(exist_ok=True)
    while time.time() - t0 < 900:
        # 2.36 (CODE.md 9aj.6), 9ap.G (2.38.2): pop-ups close by themselves after 5 s (a tap does nothing), so no
        # tap here. Each SLAP! pop-up is counted once on each phone, when that phone first shows it, so the SLAP!
        # check compares what every phone showed.
        # (each SLAP! pop-up is counted once per phone on its first draw: window.__slapFirst, see POPUP_WATCH_JS.)
        for i, p in enumerate(pages):
            act = p.evaluate('cfg => window.pubbyBot.step(cfg)', cfg)
            key = act.split(' ')[0]
            acts[key] = acts.get(key, 0) + 1
            if act.startswith('play ') or act.startswith('pick up') or act.startswith('forfeit'):
                turns_by.add(i)
        for p in pages[1:]:
            if p.locator('.host-line').count():
                host_lines.add(p.locator('.host-line').first.inner_text())
        snaps = [p.evaluate(SNAP_JS) for p in pages]
        # Screenshots of a joining phone for a look by eye (not checked).
        s1 = snaps[1]
        if s1 and s1['phase'] not in shots and not pages[1].locator('.popup-overlay').count():
            shots.add(s1['phase'])
            pages[1].screenshot(path=str(shot_dir / f'{n}p-{s1["phase"]}.png'))
        for i, p in enumerate(pages[1:], start=1):
            lk = p.evaluate(LEAKS_JS)
            if lk:
                leaks.append((i, lk[:3]))
        if swap_hold_on and snaps[0] and snaps[0]['phase'] == 'cardCheck' and hold_swap_at is None:
            hold_swap_at = time.time()
            saw_card_check = True
        if swap_hold_on and hold_swap_at is not None and any(s and s['phase'] == 'playing' for s in snaps):
            held_playing = True
        if swap_hold_on and hold_swap_at is not None and not saw_waiting:
            saw_waiting = f'Waiting for {NAMES[1]}' in pages[0].locator('main').inner_text()
        if swap_hold_on and hold_swap_at is not None and time.time() - hold_swap_at > 3:
            pages[1].evaluate('window.pubbyBotHold = false')
            swap_hold_on = False
        # Start the hold once the results screen (its ready row) is on the host's phone, not at the phase change:
        # the round-end animations come first and take a while.
        if ready_hold_on and hold_ready_at is None and pages[0].locator('.results-footer').count():
            hold_ready_at = time.time()
        if ready_hold_on and hold_ready_at is not None:
            if len(diag) < 12:
                diag.append((round(time.time() - hold_ready_at, 1), snaps[0]['phase'], pages[0].locator('main').inner_text()[-120:].replace(chr(10), ' | '), pages[1].evaluate('window.pubbyBotHoldReady'), [b.inner_text() for b in pages[1].locator('button').all()][:6]))
            # 9aq.18 A (2.40+): the Next round button shows the count only ("Waiting for 1"); the names are in the label.
            gate = pages[0].locator('button', has_text=re.compile(r'Waiting for \d+'))
            if gate.count():
                gate_text_ok = True
                gate_disabled = gate_disabled or gate.first.is_disabled()
            if time.time() - hold_ready_at > 3:
                pages[1].evaluate('window.pubbyBotHoldReady = false')
                ready_hold_on = False
        h = snaps[0]
        if h and h['log'] != last_log:
            last_log = h['log']
            last_progress = time.time()
        # Once every phone has the host's latest log, they must agree.
        if h and all(s and s['log'] == h['log'] for s in snaps):
            for i, s in enumerate(snaps[1:], start=1):
                if (s['phase'], s['round'], s['turn'], s['counts'], s['scores']) != (h['phase'], h['round'], h['turn'], h['counts'], h['scores']):
                    mismatch.append((i, s, h))
        if all(p.get_by_text('Final standings').count() for p in pages):
            done = True
            break
        if time.time() - last_progress > 45:
            break
        time.sleep(0.05)
    if cfg['swap'] and cfg['players'] <= 3:
        check(f'{n} players: a phone that has not pressed Done on its new hand holds up play', saw_card_check and not held_playing and saw_waiting,
              f'cardCheck seen {saw_card_check}, playing while held {held_playing}, host says waiting {saw_waiting}')
    if cfg['rounds'] > 1:
        check(f'{n} players: Next round is off and says "Waiting for <count>" until every phone is ready', gate_text_ok and gate_disabled,
              f'text {gate_text_ok}, disabled {gate_disabled}; diag {json.dumps(diag, ensure_ascii=False)[:1500]}')
    check(f'{n} players: game played to the end on every phone', done,
          '' if done else f'stuck: {[p.evaluate(SNAP_JS) for p in pages]} {[p.locator("main").inner_text()[:160] for p in pages]}')
    check(f'{n} players: no phone ever held another player\'s card', not leaks, str(leaks[:3]))
    check(f'{n} players: every phone agreed with the host (phase, turn, card counts, scores)', not mismatch, str(mismatch[:1]))
    check(f'{n} players: every phone played its own cards', turns_by == set(range(n)), str(sorted(turns_by)))
    if cfg['players'] <= 3:
        check(f'{n} players: hidden swap on each phone', acts.get('keep', 0) + acts.get('swap', 0) >= n, json.dumps(acts))
    print('   bot actions:', json.dumps(acts), flush=True)
    # 9ak.4 (2.37): the results footer says "<host> (host) starts the next round" on the other phones.
    want = [f'{NAMES[0]} (host) is deciding: when to start the round', f'{NAMES[0]} (host) starts the next round']
    check(f'{n} players: other phones see the host deciding (start the round, next round)', all(any(w in x for x in host_lines) for w in want) if cfg['rounds'] > 1 else any(want[0] in x for x in host_lines), str(sorted(host_lines)))
    check(f'{n} players: no reactions button on game over', all(p.locator('.reactions-toggle').count() == 0 for p in pages))
    snaps = [p.evaluate(SNAP_JS) for p in pages]
    check(f'{n} players: same final standings on every phone', all(s['ended'] == snaps[0]['ended'] for s in snaps) and snaps[0]['ended'], str([s['ended'] for s in snaps]))
    pops = [p.evaluate('window.__pops') for p in pages]
    check(f'{n} players: pop-ups shown on every phone', all(x['other'] + x.get('last', 0) > 0 for x in pops), json.dumps(pops))
    # Taps the check made itself, plus the ones the bot closed on each phone (bot.js counts them).
    slaps = [pages[i].evaluate('window.__slapFirst || 0') for i in range(n)]
    check(f'{n} players: SLAP! pop-ups shown on every phone alike', len(set(slaps)) == 1, str(slaps))
    recs = [json.loads(p.evaluate("localStorage.getItem('pubby.gameRecords') || '[]'")) for p in pages]
    check(f'{n} players: the game is saved on every phone', all(len(r) == 1 for r in recs), str([len(r) for r in recs]))
    profs = [json.loads(p.evaluate("localStorage.getItem('pubby.profiles') || '{}'")) for p in pages]
    own = all(len(profs[i].get(NAMES[i], {}).get('games', [])) == 1 for i in range(n))
    check(f'{n} players: each phone adds the game to its own profile', own)
    saved = [p.evaluate("localStorage.getItem('pubby.currentGame')") for p in pages]
    check(f'{n} players: a network game is not saved as the one-phone game', all(x in (None, 'null') for x in saved), str(saved))
    # Host goes home first: a phone still on game over keeps its screen. A pop-up still open is tapped away
    # first (as a person would); its text is printed, so a pop-up that sticks shows up in the log.
    for p in pages:
        for _ in range(30):
            pop = p.locator('.popup-overlay[data-skip]')
            if not pop.count():
                break
            print('  note: a pop-up was still open at game over:', pop.first.inner_text()[:80].replace(chr(10), ' | '), flush=True)
            pop.first.click()
            time.sleep(0.3)
    pages[0].get_by_role('button', name='Back to home').click()
    time.sleep(1.5)
    check(f'{n} players: phones keep the game over screen when the host leaves', all(p.get_by_text('Final standings').count() for p in pages[1:]))
    pages[1].get_by_role('button', name='Back to home').click()
    check(f'{n} players: Back to home on a joining phone', pages[1].get_by_role('button', name='Multiplayer').count() == 1)
    check(f'{n} players: no page errors', not errors, '; '.join(errors[:3]))
    for p in pages:
        p.context.close()


def leaving(browser, base):
    errors = []
    pages, joined = setup(browser, base, 3, errors)
    pages[0].get_by_role('button', name='Start').click()
    wait_for(lambda: all(p.locator('.screen.game').count() == 1 for p in pages), 15)
    # A joining phone leaves from the menu (asks first).
    pages[2].get_by_role('button', name='Menu').click()
    pages[2].get_by_role('button', name='Leave the game').click()
    check('leaving: asks first', pages[2].get_by_role('button', name='Tap again to leave the game').count() == 1)
    pages[2].get_by_role('button', name='Tap again to leave the game').click()
    check('leaving: the phone is back on the main menu', wait_for(lambda: pages[2].get_by_role('button', name='Multiplayer').count() == 1, 5))
    check('leaving: the host and the others are told', wait_for(lambda: all(p.locator('.net-lost').count() == 1 for p in pages[:2]), 8),
          pages[0].locator('main').inner_text()[:200])
    # A one-phone game saved before is still there after a network game.
    # The host closes the game: the other phone is told.
    pages[0].get_by_role('button', name='Menu').click()
    pages[0].get_by_role('button', name='Close the game').click()
    pages[0].get_by_role('button', name='Tap again: close the game on every phone').click()
    check('closing: host back on the main menu', wait_for(lambda: pages[0].get_by_role('button', name='Multiplayer').count() == 1, 5))
    check('closing: the other phone sees "Game closed"', wait_for(lambda: pages[1].get_by_text('Game closed').count() == 1, 8),
          pages[1].locator('main').inner_text()[:200])
    check('leaving and closing: no page errors', not errors, '; '.join(errors[:3]))
    for p in pages:
        p.context.close()


def one_phone_game_kept(browser, base):
    """A one-phone game saved on the host's phone survives a network game."""
    errors = []
    host = new_page(browser, base, errors, 'host')
    host.evaluate("""() => localStorage.setItem('pubby.profiles', JSON.stringify({}))""")
    host.goto(base + '?onephone=1')  # the one-phone button is hidden unless asked for
    host.get_by_role('button', name='New game').click()
    for name in ['Amy', 'Zed']:
        host.get_by_label('New player name').fill(name)
        host.get_by_role('button', name='Add', exact=True).click()
    host.get_by_role('button', name='Start game · 2 players').click()
    host.wait_for_selector('.screen.game')
    before = host.evaluate("localStorage.getItem('pubby.currentGame')")
    host.get_by_role('button', name='Menu').click()
    host.get_by_role('button', name='Home (game is kept)').click()
    joiner = new_page(browser, base, errors, 'joiner')
    open_lobby(host, True, 'Amy')
    open_lobby(joiner, False, 'Ben')
    add(host, joiner)
    host.get_by_role('button', name='Start').click()
    wait_for(lambda: joiner.locator('.screen.game').count() == 1, 10)
    mid = host.evaluate("localStorage.getItem('pubby.currentGame')")
    host.get_by_role('button', name='Menu').click()
    host.get_by_role('button', name='Close the game').click()
    host.get_by_role('button', name='Tap again: close the game on every phone').click()
    after = host.evaluate("localStorage.getItem('pubby.currentGame')")
    check('one-phone game kept: still saved during and after a network game', before == mid == after and before not in (None, 'null'))
    check('one-phone game kept: Carry on is back on the main menu', host.get_by_role('button', name='Carry on game (round 1)').count() == 1)
    check('one-phone game kept: no page errors', not errors, '; '.join(errors[:3]))
    host.context.close()
    joiner.context.close()


def main():
    import sys
    only = sys.argv[1:]  # e.g. "2", "leaving", "kept"; nothing = everything
    dist = ROOT / 'dist'
    httpd = serve(dist)
    base = f'http://127.0.0.1:{httpd.server_address[1]}/index.html'
    with sync_playwright() as pw:
        browser = launch(pw, args=['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'])
        for cfg in GAMES:
            if not only or str(cfg['players']) in only:
                play(cfg, browser, base)
        if not only or 'leaving' in only:
            leaving(browser, base)
        if not only or 'kept' in only:
            one_phone_game_kept(browser, base)
        browser.close()
    httpd.shutdown()
    print(f'\n{sum(results)} of {len(results)} checks passed')
    raise SystemExit(0 if all(results) else 1)


if __name__ == '__main__':
    main()
