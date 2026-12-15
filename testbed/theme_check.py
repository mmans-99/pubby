"""9bl.E.2 and 9bl.G.7 checks (CODE.md 9bl.E and 9bl.G, 4.0.0): table styles in the built app (dist/index.html).

Part 1 (9bl.E.2):
- the first screen is Classic (html[data-theme="classic"], 9bl.H.4) on a phone with no saved choice;
- the fonts of each style load with the network blocked (they are inside the page): document.fonts.check;
- Settings › Table style has three choices, each with a card back; tapping one switches the whole app at once;
- the logo uses the headline font of the chosen style (Fraunces, Bricolage Grotesque, Limelight);
- the choice is still there after a reload, and the page has no errors.

Part 2 (9bl.G.7): no text the eye can't read. For each style, the screens are visited (home, Profiles,
Past games, the setup screen, a game on a phone, the ☰ menu, Settings scrolled to the bottom, Quick rules,
the pop-ups and sheets a game shows, the results tabs, game over, and a landscape table at 740 × 360).
On each screen every visible piece of text is measured: its colour against the first background that is
not transparent. Text under 4.5:1 fails (3:1 for text 24 px and up, or bold 18.66 px and up).
Disabled controls are skipped (WCAG exempts them). One screenshot per screen per style goes to
testbed/shots/theme/.

Not covered here (checked by hand, the test build checklist): landscape and tablet layouts.

Usage: npm run build && python3 testbed/theme_check.py
"""
import pathlib
import re
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from pwbrowser import SHOTS, launch  # noqa: E402
from solo_check import BOT, advance  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parent.parent
APP = (ROOT / 'dist' / 'index.html').as_uri()
THEME_SHOTS = pathlib.Path(SHOTS) / 'theme'
results = []

# theme -> (choice label, headline family, body family)
THEMES = {
    'classic': ('Classic', None, None),  # 9bl.H.4: system fonts, no bundled face to check
    'pub': ('Modern pub', 'Fraunces', 'Figtree'),
    'modern': ('Clean modern', 'Bricolage Grotesque', 'Figtree'),
    'deco': ('Speakeasy', 'Limelight', 'Josefin Sans'),
    'neon': ('Neon 80s', 'Righteous', 'Outfit'),  # 9br.E.4 (4.3.0)
    'warehouse': ('Warehouse', 'Archivo Black', 'Space Grotesk'),  # 9br.E.4
}

# In-page contrast scan: returns the failing text pieces and how many were measured.
SCAN_JS = r"""() => {
  const parse = (s) => {
    const m = s && s.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(/[\s,\/]+/).filter(Boolean).map(Number);
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  };
  const blend = (fg, bg) => ({ r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a), a: 1 });
  const lum = (c) => {
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
  };
  const rgb = (c) => `rgb(${Math.round(c.r)}, ${Math.round(c.g)}, ${Math.round(c.b)})`;
  const vw = window.innerWidth, vh = window.innerHeight;
  const fails = [];
  let measured = 0, gradient = 0;
  for (const el of document.body.querySelectorAll('*')) {
    if (!(el instanceof HTMLElement)) continue;
    const own = [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()).map((n) => n.textContent.trim()).join(' ');
    if (!own) continue;
    if (el.closest('[disabled], [aria-disabled="true"], .disabled')) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.fontSize) < 1) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw) continue;
    let op = 1;
    for (let a = el; a; a = a.parentElement) op *= parseFloat(getComputedStyle(a).opacity);
    if (op < 0.99) continue; // fading in or out: measured again later
    const fg0 = parse(cs.color);
    if (!fg0) continue;
    // Background: the first non-transparent colour going up; semi-transparent layers are blended onto the opaque one below.
    const stack = [];
    let overGradient = false;
    for (let a = el; a; a = a.parentElement) {
      const cs2 = getComputedStyle(a);
      const c = parse(cs2.backgroundColor);
      if (cs2.backgroundImage && cs2.backgroundImage !== 'none' && !(c && c.a >= 0.99)) overGradient = true;
      if (c && c.a > 0) { stack.push(c); if (c.a >= 0.99) break; }
    }
    if (overGradient) { gradient++; continue; }
    let bg = { r: 255, g: 255, b: 255, a: 1 };
    if (stack.length && stack[stack.length - 1].a >= 0.99) bg = stack.pop();
    for (let i = stack.length - 1; i >= 0; i--) bg = blend(stack[i], bg);
    const fg = blend(fg0, bg);
    const hi = Math.max(lum(fg), lum(bg)), lo = Math.min(lum(fg), lum(bg));
    const ratio = (hi + 0.05) / (lo + 0.05);
    const size = parseFloat(cs.fontSize), weight = parseInt(cs.fontWeight, 10) || 400;
    const need = size >= 24 || (weight >= 700 && size >= 18.66) ? 3 : 4.5;
    measured++;
    if (ratio < need) {
      fails.push({ text: own.slice(0, 48), color: rgb(fg0), bg: rgb(bg), ratio: Math.round(ratio * 100) / 100, need, size, sel: el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '') });
    }
  }
  return { measured, gradient, fails };
}"""

# What the screen is: the first pop-up title, a sheet heading, the results, the table, or the first heading.
TAG_JS = r"""() => {
  const slap = document.querySelector('.popup-overlay .slap-word');
  if (slap) return 'pop-up ' + slap.textContent.trim();
  const vr = document.querySelector('.vote-word');
  if (vr && vr.getClientRects().length) return 'vote result ' + vr.textContent.trim();
  if (document.querySelector('.vote-card') && document.querySelector('.vote-card .vote-yes')) return 'vote sheet';
  const pop = document.querySelector('.popup-overlay .popup-title');
  if (pop) return 'pop-up ' + pop.textContent.trim();
  const sheet = document.querySelector('.sheet h2, .sheet .sheet-head h2, [role="dialog"] h2');
  if (sheet && sheet.getClientRects().length) return 'sheet ' + sheet.textContent.trim();
  if (document.querySelector('.results-frame')) return 'results';
  if (document.querySelector('.round-table')) return 'table';
  const h = document.querySelector('main h1, main h2, h1');
  return h ? h.textContent.trim() : 'screen';
}"""


FIT_JS = r"""() => [...document.querySelectorAll('.action-row > button.big, .action-main > button.big')]
  .filter((b) => b.getClientRects().length)
  .map((b) => ({ text: b.textContent.trim(), sw: b.scrollWidth, cw: b.clientWidth }))"""


def check(name, ok, detail=''):
    results.append(ok)
    print(('PASS ' if ok else 'FAIL ') + name + (f' ({detail})' if detail else ''), flush=True)


def theme_attr(page):
    return page.evaluate("document.documentElement.dataset.theme || ''")


def logo_family(page):
    # 9bw.B (5.0.0): the logo is a picture; the canvas records the style's logo font.
    return page.evaluate("document.querySelector('.logo-art')?.dataset.font || ''")


def fonts_ok(page, family):
    return page.evaluate(
        "(f) => document.fonts.load('16px \"' + f + '\"').then(() => document.fonts.check('16px \"' + f + '\"'))",
        family,
    )


def open_sheet(page):
    page.locator('.sound-btn').first.click()
    page.wait_for_selector('#app .theme-row')


def slug(text):
    return re.sub(r'[^a-z0-9]+', '-', text.lower()).strip('-')[:60] or 'screen'


class Contrast:
    """Collects the contrast results for one style: per screen, the failing pieces."""

    def __init__(self, key, label):
        self.key, self.label = key, label
        self.screens = {}  # tag -> list of fail dicts
        self.measured = {}  # tag -> count of pieces measured
        self.gradient = {}  # tag -> count of pieces on a gradient (not measured by colour; the screenshots show them)
        self.shots = set()
        self.fit = {}  # viewport -> {'seen': n, 'cut': [texts whose label is cut]}

    def probe(self, page, vp):
        """9bl.G.B: the big action button's label must fit (scrollWidth <= clientWidth) at this viewport."""
        rec = self.fit.setdefault(vp, {'seen': 0, 'cut': []})
        for b in page.evaluate(FIT_JS):
            rec['seen'] += 1
            if b['sw'] > b['cw'] + 1 and not any(c == b['text'] for c in rec['cut']):
                rec['cut'].append(b['text'])

    def scan(self, page, tag=None):
        tag = tag or page.evaluate(TAG_JS)
        res = page.evaluate(SCAN_JS)
        fails = self.screens.setdefault(tag, [])
        self.measured[tag] = self.measured.get(tag, 0) + res['measured']
        self.gradient[tag] = self.gradient.get(tag, 0) + res['gradient']
        for f in res['fails']:
            if not any(g['text'] == f['text'] and g['color'] == f['color'] and g['bg'] == f['bg'] for g in fails):
                fails.append(f)
        if tag not in self.shots:
            self.shots.add(tag)
            THEME_SHOTS.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=str(THEME_SHOTS / f'{self.key}-{slug(tag)}.png'))
        return tag

    def report(self):
        bad = 0
        for tag in self.screens:
            fails = self.screens[tag]
            ok = not fails
            bad += len(fails)
            detail = f'{self.measured.get(tag, 0)} pieces measured, {self.gradient.get(tag, 0)} on a gradient (by eye)'
            check(f'{self.label}: text is readable on "{tag}"', ok, detail)
            for f in fails[:8]:
                print(f'      {f["ratio"]}:1 (need {f["need"]}) "{f["text"]}" colour {f["color"]} on {f["bg"]} [{f["sel"]}, {f["size"]:.0f}px]', flush=True)
        for vp, rec in self.fit.items():
            ok = rec['seen'] > 0 and not rec['cut']
            check(f'{self.label}: the action button label is whole at {vp}', ok,
                  f'{rec["seen"]} button reads' + (f', cut: {rec["cut"]}' if rec['cut'] else ''))
            if rec['seen'] == 0:
                print(f'      no action button seen at {vp}', flush=True)
            bad += 0 if ok else 1
        return bad


def start_from_setup(page):
    """The rest of solo_check.start_solo, from the setup screen (already open): profile, Fast, start."""
    if page.get_by_label('New profile name').count() and page.get_by_role('button', name='Sam', exact=True).count() == 0:
        page.get_by_label('New profile name').fill('Sam')
        page.get_by_role('button', name='Add', exact=True).click()
    for _ in range(300):
        if page.get_by_role('button', name='Sam', exact=True).count():
            break
        advance(page, 100)
    page.get_by_role('button', name='Sam', exact=True).click()
    page.get_by_role('button', name='Fast', exact=True).click()
    page.get_by_role('button', name=re.compile(r'Start game · you and 3 computer players')).click()
    page.wait_for_selector('.round-table')


def propose_ten(page):
    """As popups_check.py: Sam proposes 10 points from the target sheet, so a vote comes up (vote sheet, YES!)."""
    if not page.locator('.target-btn').count():
        return False
    page.locator('.target-btn').first.click()
    advance(page, 100)
    if not page.locator('.target-sheet').count():
        return False
    value = int(page.locator('.target-sheet .step-value').inner_text())
    while value < 10:
        page.get_by_role('button', name='One more', exact=True).click()
        value += 1
    while value > 10:
        page.get_by_role('button', name='One less', exact=True).click()
        value -= 1
    page.get_by_role('button', name='Propose 10 points', exact=True).click()
    if page.locator('.target-sheet .sheet-row[aria-label="Sam"]').count():
        page.locator('.target-sheet .sheet-row[aria-label="Sam"]').first.click()
    advance(page, 100)
    return True


def clear_pops(page):
    """Tap away the pop-ups that can be tapped away (as results_check.py does), so the screen underneath can be reached."""
    for _ in range(30):
        pop = page.locator('.popup-overlay[data-skip]')
        if not pop.count():
            return
        pop.first.click()
        advance(page, 50)


def must_reach(name, fn, con, page):
    """Run one visit; a screen that can't be reached is a failed check (so no screen is skipped silently)."""
    try:
        fn()
        return True
    except Exception as e:  # noqa: BLE001 - report and carry on with the next screen
        check(f'{con.label}: could reach "{name}"', False, str(e).splitlines()[0][:120])
        try:
            page.keyboard.press('Escape')
        except Exception:  # noqa: BLE001
            pass
        return False


def contrast_run(p, key, label, rounds_limit=6000):
    """One style: home, setup, a game on a phone (with the menu, Settings, rules and the results), then a landscape table."""
    con = Contrast(key, label)
    browser = launch(p, )
    ctx = browser.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    ctx.route('http*://**', lambda route: route.abort())  # offline: everything comes from the page
    ctx.add_init_script(f"try {{ localStorage.setItem('pubby.theme.v1', '{key}'); }} catch (e) {{}}")
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.clock.install()  # the game runs on the fake clock (as in solo_check)
    page.goto(APP)
    page.wait_for_selector('h1:has-text("Pubby")')
    check(f'{label}: the page opens in this style', theme_attr(page) == key, theme_attr(page))

    con.scan(page)  # home

    def visit_profiles():
        page.get_by_role('button', name=re.compile(r'^Profiles \(')).click()
        page.wait_for_timeout(150)
        con.scan(page, 'profiles')
        page.get_by_role('button', name=re.compile(r'Back')).first.click()
        page.wait_for_timeout(150)

    def visit_past():
        page.get_by_role('button', name=re.compile(r'^Past games \(')).click()
        page.wait_for_timeout(150)
        con.scan(page, 'past games')
        page.get_by_role('button', name=re.compile(r'Back')).first.click()
        page.wait_for_timeout(150)

    must_reach('Profiles', visit_profiles, con, page)
    must_reach('Past games', visit_past, con, page)

    def open_setup():
        page.get_by_role('button', name='Play against the computer').click()
        page.get_by_role('heading', name='Computer players').wait_for()
        page.wait_for_timeout(150)
        con.scan(page, 'setup')
    must_reach('setup', open_setup, con, page)

    try:
        start_from_setup(page)
        page.evaluate(BOT)
        proposed = False
        for _ in range(40):  # the target button shows once the round is dealt
            if page.locator('.round-table').count() and not proposed:
                proposed = propose_ten(page)
                break
            advance(page, 100)
    except Exception as e:  # noqa: BLE001
        check(f'{label}: a game starts', False, str(e).splitlines()[0][:120])
        ctx.close()
        browser.close()
        return con

    cfg = {'players': 3, 'rounds': 4, 'manualDeal': False, 'swap': False, 'reshuffle': False,
           'ultimate': True, 'voteYes': True, 'forfeitChance': 0.3, 'jokers': True, 'stayAtEnd': False, 'holdVotes': True, 'callerNot': 'Sam'}  # Sam is asked to vote (vote sheet); the bot calls the rest
    visits = {'menu': False, 'settings': False, 'rules': False}
    small_done = []  # the 740x360 and 320x640 passes, run mid-game (the game is over by the results)
    i = 0
    seen_results = False
    games = 1  # a new game starts when one ends before the rare screens (SLAP!, HAHAHA!, vote, YES!) have all been seen
    read_errors = []  # a screen that could not be read at a step (reported as a failed check, the run goes on)
    vote_seen = False  # the vote sheet is read the first time it is on screen
    rare = ('pop-up SLAP!', 'vote result YES!')  # the HAHAHA! and vote sheet are not required (static check instead, user 2026-12-08)
    for i in range(rounds_limit):
        # The vote alert ("Vote now") is tapped open as a person would; the vote sheet is then answered below.
        try:
            if page.locator('.popup-overlay .vote-now').count():
                page.locator('.popup-overlay .vote-now').first.click(timeout=1000)
                advance(page, 100)
                continue
        except Exception:  # noqa: BLE001
            pass
        # The vote sheet: the first time a vote card with its ballot rows is on screen (the YES/NO card, or the
        # waiting card on the proposer's phone, which has no buttons), it is read once.
        if not vote_seen and page.locator('.vote-card .ballot-row').count():
            vote_seen = True
            try:
                con.scan(page, 'vote sheet')
            except Exception as e:  # noqa: BLE001
                read_errors.append(str(e).splitlines()[0][:160])
        if page.locator('.vote-card .vote-yes').count():  # our own vote: held by the bot, answered here
            try:
                page.locator('.vote-card .vote-yes').first.click(timeout=1000)
            except Exception:  # noqa: BLE001
                pass
        action = page.evaluate('cfg => window.pubbyBot.step(cfg)', cfg)
        advance(page, 100)
        try:
            con.scan(page)  # every step: pop-ups and votes can be on screen for only a few steps
        except Exception as e:  # noqa: BLE001
            read_errors.append(str(e).splitlines()[0][:160])
        if action == 'GAME OVER' and page.get_by_role('button', name=re.compile(r'Play against the computer')).count():
            if all(any(k.startswith(r) for k in con.screens) for r in rare) or games >= 6:
                break
            games += 1
            page.get_by_role('button', name='Play against the computer').click()
            page.get_by_role('heading', name='Computer players').wait_for()
            start_from_setup(page)
            page.evaluate(BOT)
            proposed = False
            for _ in range(40):
                if page.locator('.round-table').count() and not proposed:
                    proposed = propose_ten(page)
                    break
                advance(page, 100)
            continue
        if i % 7 == 0 and page.locator('.popup-overlay').count() == 0 and page.locator('.round-table').count():
            if not visits['menu']:
                def visit_menu():
                    page.locator('.menu-btn').first.click()
                    page.wait_for_timeout(120)
                    con.scan(page, 'menu open')
                    page.locator('.menu-btn').first.click()
                    page.wait_for_timeout(120)
                visits['menu'] = must_reach('the ☰ menu', visit_menu, con, page)
            elif not visits['settings']:
                def visit_settings():
                    page.locator('.sound-btn').first.click()
                    page.wait_for_selector('#app .sound-sheet')
                    page.evaluate("() => { const b = document.querySelector('#app .sound-sheet [data-scroll]') || document.querySelector('#app .sound-sheet'); b.scrollTop = b.scrollHeight; }")
                    page.wait_for_timeout(120)
                    con.scan(page, 'settings bottom')
                    page.get_by_role('button', name='Close').first.click()
                    page.wait_for_timeout(120)
                visits['settings'] = must_reach('Settings', visit_settings, con, page)
            elif not visits['rules']:
                def visit_rules():
                    page.locator('.rules-btn').first.click()
                    page.wait_for_selector('.rules-sheet')
                    page.wait_for_timeout(120)
                    con.scan(page, 'quick rules')
                    page.get_by_role('button', name='Close').first.click()
                    page.wait_for_timeout(120)
                visits['rules'] = must_reach('Quick rules', visit_rules, con, page)
        if i >= 300 and len(small_done) < 2 and page.locator('.round-table').count() and page.locator('.popup-overlay').count() == 0:
            vp = ((740, 360), (320, 640))[len(small_done)]
            name = f'{vp[0]}x{vp[1]}'
            page.set_viewport_size({'width': vp[0], 'height': vp[1]})
            page.wait_for_timeout(200)
            for _ in range(300):
                page.evaluate('cfg => window.pubbyBot.step(cfg)', cfg)
                advance(page, 100)
                if page.locator('.round-table').count():
                    con.probe(page, name)
                    if page.locator('.popup-overlay').count() == 0:
                        con.scan(page, f'table {name}')
                if con.fit.get(name, {}).get('seen', 0) >= 3:
                    break
            small_done.append(name)
            page.set_viewport_size({'width': 390, 'height': 844})
            page.wait_for_timeout(200)
        if page.locator('.results-frame').count() == 1 and not seen_results:
            seen_results = True
            for tab in ('Places', 'Points', 'Awards'):
                def visit_tab(tab=tab):
                    clear_pops(page)
                    page.get_by_role('tab', name=tab).click()
                    page.wait_for_timeout(120)
                    con.scan(page, f'results {tab}')
                must_reach(f'results {tab}', visit_tab, con, page)
        # 9bl.G.7: play on until the rarer screens have been seen (SLAP!, HAHAHA!, the vote sheet, YES!), then stop.
        if seen_results and all(any(k.startswith(r) for k in con.screens) for r in rare):
            break
    try:
        con.scan(page)
    except Exception as e:  # noqa: BLE001
        read_errors.append(str(e).splitlines()[0][:160])
    check(f'{label}: every screen could be read during the game', not read_errors, '; '.join(read_errors[:2]))
    missing = [r for r in rare if not any(k.startswith(r) for k in con.screens)]
    check(f'{label}: reached SLAP! and YES!', not missing, 'not reached: ' + ', '.join(missing) if missing else f'{games} game(s)')
    check(f'{label}: no page errors in the game', not errors, '; '.join(errors[:3]))

    ctx.close()
    browser.close()
    return con


# 9bl.G.7 (static, user 2026-12-08): the colour pairs of the sheets, the HAHAHA! word and the YES/NO buttons,
# read from src/ui/styles.css in each theme block. A missing variable falls back to :root.
STATIC_PAIRS = [
    ('haha-ink', 'haha-burst', 3.0),   # HAHAHA! is large text: 3:1
    ('sheet-ink', 'sheet', 4.5),
    ('sheet-muted', 'sheet', 4.5),
    ('yes-ink', 'yes', 4.5),
    ('no-ink', 'no', 4.5),
]
STATIC_BLOCKS = {'classic': 'Classic', 'pub': 'Modern pub', 'modern': 'Clean modern', 'deco': 'Speakeasy', 'neon': 'Neon 80s', 'warehouse': 'Warehouse'}


def _lum_hex(h):
    h = h.lstrip('#')
    if len(h) == 3:
        h = ''.join(c * 2 for c in h)
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    f = [v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4 for v in c]
    return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]


def _ratio(a, b):
    hi, lo = max(_lum_hex(a), _lum_hex(b)), min(_lum_hex(a), _lum_hex(b))
    return (hi + 0.05) / (lo + 0.05)


def _hexes(value):
    """The #rgb and #rrggbb colours in a CSS value, in order (gradient stops included)."""
    return [m.group(0) for m in re.finditer(r'#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![0-9a-zA-Z])', value)]


def static_pairs():
    """Reads styles.css; one check per style and pair. Returns the number of failing pairs."""
    css = (ROOT / 'src' / 'ui' / 'styles.css').read_text(encoding='utf-8')
    blocks = {}
    for m in re.finditer(r'^((?::root|html\[data-theme="(\w+)"\])[^{]*)\{(.*?)^\}', css, re.S | re.M):
        # 9bl.H.4: the Classic block is ':root, html[data-theme="classic"], ...', so it reads as Classic.
        name = 'classic' if 'data-theme="classic"' in m.group(1) or m.group(1).startswith(':root') else m.group(2)
        decl = dict(re.findall(r'--([\w-]+):\s*([^;]+);', m.group(3)))
        blocks.setdefault(name, {}).update({k: v.strip() for k, v in decl.items()})
    root = blocks.get('classic', {})
    bad = 0
    for key, label in STATIC_BLOCKS.items():
        block = blocks.get(key, {})
        for ink, bg, need in STATIC_PAIRS:
            ink_v = block.get(f't-{ink}', root.get(f't-{ink}'))
            bg_v = block.get(f't-{bg}', root.get(f't-{bg}'))
            name = f'static: {label}: --t-{ink} on --t-{bg}'
            if not ink_v or not bg_v:
                check(name, False, 'variable missing')
                bad += 1
                continue
            ink_hex = _hexes(ink_v)
            stops = _hexes(bg_v)
            if not ink_hex or not stops:
                check(name, False, f'no hex colour in {ink_v[:30]!r} / {bg_v[:30]!r}')
                bad += 1
                continue
            ink_c = ink_hex[0]
            worst = min(stops, key=lambda h: _ratio(ink_c, h))
            r = _ratio(ink_c, worst)
            ok = r >= need
            kind = 'gradient, lowest stop' if len(stops) > 1 else 'solid'
            check(name, ok, f'{r:.2f}:1 need {need}:1, {ink_c} on {worst} ({kind}, {len(stops)} stop(s))')
            bad += 0 if ok else 1
    return bad


def main():
    with sync_playwright() as p:
        browser = launch(p, )
        ctx = browser.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
        # No network: everything must come from the page itself (fonts included).
        ctx.route('http*://**', lambda route: route.abort())
        page = ctx.new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(APP)
        page.wait_for_selector('h1:has-text("Pubby")')
        page.evaluate("localStorage.removeItem('pubby.theme.v1')")
        page.reload()
        page.wait_for_selector('h1:has-text("Pubby")')

        check('a new phone opens in Classic', theme_attr(page) == 'classic', theme_attr(page))
        for key, (label, head, body) in THEMES.items():
            if head:
                check(f'{label}: headline font loads offline', fonts_ok(page, head) is True, head)
            if body:
                check(f'{label}: body font loads offline', fonts_ok(page, body) is True, body)

        open_sheet(page)
        choices = page.locator('#app .theme-row .style-choice')
        check('Settings shows six table styles', choices.count() == 6, str(choices.count()))
        check('each style has a card-back preview', page.locator('#app .theme-row [data-theme-preview] .card-back').count() == 6)

        for key, (label, head, body) in THEMES.items():
            page.locator(f'#app .theme-row .style-choice:has-text("{label}")').click()
            page.wait_for_timeout(250)
            check(f'{label}: the whole app switches at once', theme_attr(page) == key, theme_attr(page))
            check(f'{label}: the chosen one is marked', page.locator(f'#app .theme-row .style-choice.on:has-text("{label}")').count() == 1)
            check(f'{label}: the line under the title names it', f'Chosen: {label}' in page.locator('#app .theme-row').inner_text())
            check(f'{label}: Settings is still open (no pop-up, no reload)', page.locator('#app .sound-sheet').count() == 1)

        page.locator('#app .sound-sheet .ghost:has-text("Close")').first.click()
        page.wait_for_timeout(200)
        page.evaluate("localStorage.setItem('pubby.theme.v1', 'deco')")
        page.reload()
        page.wait_for_selector('h1:has-text("Pubby")')
        check('Speakeasy is kept after a reload', theme_attr(page) == 'deco', theme_attr(page))
        check('the logo uses the Speakeasy headline font', 'Limelight' in logo_family(page), logo_family(page))

        page.evaluate("localStorage.setItem('pubby.theme.v1', 'modern')")
        page.reload()
        page.wait_for_selector('h1:has-text("Pubby")')
        check('the logo uses the Clean modern headline font', 'Bricolage Grotesque' in logo_family(page), logo_family(page))

        # 9br.E.4 (4.3.0): the two new styles also keep their choice and their logo font.
        for key, font in (('neon', 'Righteous'), ('warehouse', 'Archivo Black')):
            page.evaluate(f"localStorage.setItem('pubby.theme.v1', '{key}')")
            page.reload()
            page.wait_for_selector('h1:has-text("Pubby")')
            check(f'{key} is kept after a reload', theme_attr(page) == key, theme_attr(page))
            check(f'the logo uses the {font} headline font', font in logo_family(page), logo_family(page))

        page.evaluate("localStorage.setItem('pubby.theme.v1', 'classic')")
        page.reload()
        page.wait_for_selector('h1:has-text("Pubby")')
        check('Classic is kept after a reload', theme_attr(page) == 'classic', theme_attr(page))

        check('no page errors', not errors, '; '.join(errors[:3]))
        browser.close()

        # 9bl.G.7 (static): the pairs in styles.css, one check per style and pair.
        bad_total = static_pairs()
        # 9bl.G.7: every style, every screen, text readable.
        for key, (label, head, body) in THEMES.items():
            print(f'\n== contrast: {label} ==', flush=True)
            con = contrast_run(p, key, label)
            bad_total += con.report()
    failed = results.count(False)
    print(f'{len(results) - failed} checks passed, {failed} failed' if failed else f'{len(results)} checks passed')
    print(f'contrast: {bad_total} text piece(s) under the reading rule (listed above)')
    return 1 if failed or bad_total else 0


if __name__ == '__main__':
    raise SystemExit(main())
