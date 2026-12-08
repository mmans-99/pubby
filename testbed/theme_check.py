"""9bl.E.2 and 9bl.G.7 checks (CODE.md 9bl.E and 9bl.G, 4.0.0): table styles in the built app (dist/index.html).

Part 1 (9bl.E.2):
- the first screen is Modern pub (html[data-theme="pub"]) on a phone with no saved choice;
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
    'pub': ('Modern pub', 'Fraunces', 'Figtree'),
    'modern': ('Clean modern', 'Bricolage Grotesque', 'Figtree'),
    'deco': ('Speakeasy', 'Limelight', 'Josefin Sans'),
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
  let measured = 0;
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
    for (let a = el; a; a = a.parentElement) {
      const c = parse(getComputedStyle(a).backgroundColor);
      if (c && c.a > 0) { stack.push(c); if (c.a >= 0.99) break; }
    }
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
  return { measured, fails };
}"""

# What the screen is: the first pop-up title, a sheet heading, the results, the table, or the first heading.
TAG_JS = r"""() => {
  const pop = document.querySelector('.popup-overlay .popup-title');
  if (pop) return 'pop-up ' + pop.textContent.trim();
  const sheet = document.querySelector('.sheet h2, .sheet .sheet-head h2, [role="dialog"] h2');
  if (sheet && sheet.getClientRects().length) return 'sheet ' + sheet.textContent.trim();
  if (document.querySelector('.results-frame')) return 'results';
  if (document.querySelector('.round-table')) return 'table';
  const h = document.querySelector('main h1, main h2, h1');
  return h ? h.textContent.trim() : 'screen';
}"""


def check(name, ok, detail=''):
    results.append(ok)
    print(('PASS ' if ok else 'FAIL ') + name + (f' ({detail})' if detail else ''), flush=True)


def theme_attr(page):
    return page.evaluate("document.documentElement.dataset.theme || ''")


def logo_family(page):
    return page.evaluate("getComputedStyle(document.querySelector('.logo h1')).fontFamily")


def fonts_ok(page, family):
    return page.evaluate(
        "(f) => document.fonts.load('16px \"' + f + '\"').then(() => document.fonts.check('16px \"' + f + '\"'))",
        family,
    )


def open_sheet(page):
    page.locator('.sound-btn').first.click()
    page.wait_for_selector('.theme-row')


def slug(text):
    return re.sub(r'[^a-z0-9]+', '-', text.lower()).strip('-')[:60] or 'screen'


class Contrast:
    """Collects the contrast results for one style: per screen, the failing pieces."""

    def __init__(self, key, label):
        self.key, self.label = key, label
        self.screens = {}  # tag -> list of fail dicts
        self.measured = {}  # tag -> count of pieces measured
        self.shots = set()

    def scan(self, page, tag=None):
        tag = tag or page.evaluate(TAG_JS)
        res = page.evaluate(SCAN_JS)
        fails = self.screens.setdefault(tag, [])
        self.measured[tag] = self.measured.get(tag, 0) + res['measured']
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
            detail = f'{self.measured.get(tag, 0)} pieces measured'
            check(f'{self.label}: text is readable on "{tag}"', ok, detail)
            for f in fails[:8]:
                print(f'      {f["ratio"]}:1 (need {f["need"]}) "{f["text"]}" colour {f["color"]} on {f["bg"]} [{f["sel"]}, {f["size"]:.0f}px]', flush=True)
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


def contrast_run(p, key, label, rounds_limit=2600):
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
    except Exception as e:  # noqa: BLE001
        check(f'{label}: a game starts', False, str(e).splitlines()[0][:120])
        ctx.close()
        browser.close()
        return con

    cfg = {'players': 3, 'rounds': 2, 'manualDeal': False, 'swap': False, 'reshuffle': False,
           'ultimate': True, 'voteYes': True, 'forfeitChance': 0.3, 'jokers': True, 'stayAtEnd': True}
    visits = {'menu': False, 'settings': False, 'rules': False}
    i = 0
    seen_results = False
    for i in range(rounds_limit):
        page.evaluate('cfg => window.pubbyBot.step(cfg)', cfg)
        advance(page, 100)
        con.scan(page)  # every step: pop-ups and votes can be on screen for only a few steps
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
                    page.wait_for_selector('.sound-sheet')
                    page.evaluate("() => { const b = document.querySelector('.sound-sheet [data-scroll]') || document.querySelector('.sound-sheet'); b.scrollTop = b.scrollHeight; }")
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
        if page.locator('.results-frame').count() == 1 and not seen_results:
            seen_results = True
            for tab in ('Places', 'Points', 'Awards'):
                def visit_tab(tab=tab):
                    clear_pops(page)
                    page.get_by_role('tab', name=tab).click()
                    page.wait_for_timeout(120)
                    con.scan(page, f'results {tab}')
                must_reach(f'results {tab}', visit_tab, con, page)
        if seen_results and i > 1500:
            break  # the game has had time to reach game over and the results
    con.scan(page)
    check(f'{label}: no page errors in the game', not errors, '; '.join(errors[:3]))

    # Landscape phone, table at 740 x 360 (one game).
    page.set_viewport_size({'width': 740, 'height': 360})
    page.wait_for_timeout(200)
    for _ in range(120):
        page.evaluate('cfg => window.pubbyBot.step(cfg)', cfg)
        advance(page, 100)
        if page.locator('.round-table').count() and page.locator('.popup-overlay').count() == 0:
            con.scan(page, 'table 740x360')
            break
    ctx.close()
    browser.close()
    return con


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

        check('a new phone opens in Modern pub', theme_attr(page) == 'pub', theme_attr(page))
        for key, (label, head, body) in THEMES.items():
            check(f'{label}: headline font loads offline', fonts_ok(page, head) is True, head)
            check(f'{label}: body font loads offline', fonts_ok(page, body) is True, body)

        open_sheet(page)
        choices = page.locator('.theme-row .style-choice')
        check('Settings shows three table styles', choices.count() == 3, str(choices.count()))
        check('each style has a card-back preview', page.locator('.theme-row [data-theme-preview] .card-back').count() == 3)

        for key, (label, head, body) in THEMES.items():
            page.locator(f'.theme-row .style-choice:has-text("{label}")').click()
            page.wait_for_timeout(250)
            check(f'{label}: the whole app switches at once', theme_attr(page) == key, theme_attr(page))
            check(f'{label}: the chosen one is marked', page.locator(f'.theme-row .style-choice.on:has-text("{label}")').count() == 1)
            check(f'{label}: the line under the title names it', f'Chosen: {label}' in page.locator('.theme-row').inner_text())
            check(f'{label}: Settings is still open (no pop-up, no reload)', page.locator('.sound-sheet').count() == 1)

        page.locator('.sound-sheet .ghost:has-text("Close")').first.click()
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

        check('no page errors', not errors, '; '.join(errors[:3]))
        browser.close()

        # 9bl.G.7: every style, every screen, text readable.
        bad_total = 0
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
