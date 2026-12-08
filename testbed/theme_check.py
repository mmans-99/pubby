"""9bl.E.2 check (CODE.md 9bl.E, 4.0.0): table styles in the built app (dist/index.html).

- the first screen is Modern pub (html[data-theme="pub"]) on a phone with no saved choice;
- the fonts of each style load with the network blocked (they are inside the page): document.fonts.check;
- Settings › Table style has three choices, each with a card back; tapping one switches the whole app at once;
- the logo uses the headline font of the chosen style (Fraunces, Bricolage Grotesque, Limelight);
- the choice is still there after a reload, and the page has no errors.

Not covered here (checked by hand, the test build checklist): SLAP!, round over, results, landscape and tablet.

Usage: npm run build && python3 testbed/theme_check.py
"""
import pathlib

from playwright.sync_api import sync_playwright
from pwbrowser import SHOTS, launch

ROOT = pathlib.Path(__file__).resolve().parent.parent
APP = (ROOT / 'dist' / 'index.html').as_uri()
results = []

# theme -> (choice label, headline family, body family)
THEMES = {
    'pub': ('Modern pub', 'Fraunces', 'Figtree'),
    'modern': ('Clean modern', 'Bricolage Grotesque', 'Figtree'),
    'deco': ('Speakeasy', 'Limelight', 'Josefin Sans'),
}


def check(name, ok, detail=''):
    results.append(ok)
    print(('PASS ' if ok else 'FAIL ') + name + (f' ({detail})' if detail else ''))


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
    failed = results.count(False)
    print(f'{len(results) - failed} checks passed, {failed} failed' if failed else f'{len(results)} checks passed')
    return 1 if failed else 0


if __name__ == '__main__':
    raise SystemExit(main())
