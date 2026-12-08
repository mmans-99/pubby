"""9az.1 check (CODE.md 9az.6 item 1, 3.7.0): Settings › Computer players in the built app (dist/index.html).

- the sound sheet has a "Computer players" row with Classic and Like people, Classic chosen by default;
- 9bb.A (3.7.1): the chosen choice is filled green, the other is an outline, and the line under the title follows it;
- Like people can be chosen, and the choice is still there after a reload (kept on the phone).

Usage: npm run build && python3 testbed/style_check.py
"""
import pathlib
import sys

from playwright.sync_api import sync_playwright
from pwbrowser import SHOTS, launch

ROOT = pathlib.Path(__file__).resolve().parent.parent
APP = (ROOT / 'dist' / 'index.html').as_uri()
results = []


def check(name, ok, detail=''):
    results.append(ok)
    print(('PASS ' if ok else 'FAIL ') + name + (f' ({detail})' if detail else ''))


def open_sheet(page):
    page.locator('.sound-btn').first.click()
    page.wait_for_selector('.sound-sheet .style-row')


def pressed(page, label):
    return page.locator(f'.style-row button:text-is("{label}")').get_attribute('aria-pressed')


def main():
    with sync_playwright() as p:
        browser = launch(p, )
        ctx = browser.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
        page = ctx.new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(APP)
        page.wait_for_selector('h1:has-text("Pubby")')
        page.evaluate("localStorage.removeItem('pubby.ai.style.v1')")
        page.reload()
        page.wait_for_selector('h1:has-text("Pubby")')

        open_sheet(page)
        row = page.locator('.style-row')
        check('the Settings sheet has a "Computer players" row', row.count() == 1 and 'Computer players' in row.inner_text())
        check('Classic is chosen by default', pressed(page, 'Classic') == 'true' and pressed(page, 'Like people') == 'false')

        page.locator('.style-row button:text-is("Like people")').click()
        page.wait_for_timeout(200)
        check('Like people can be chosen', pressed(page, 'Like people') == 'true' and pressed(page, 'Classic') == 'false')

        page.reload()
        page.wait_for_selector('h1:has-text("Pubby")')
        open_sheet(page)
        check('the choice is kept after a reload', pressed(page, 'Like people') == 'true')

        page.locator('.style-row button:text-is("Classic")').click()
        page.wait_for_timeout(200)
        check('Classic can be chosen again', pressed(page, 'Classic') == 'true')

        # 9bb.A (3.7.1): the chosen button is filled green (not the sheet colour), the other is an outline, and the
        # line under the title follows the choice.
        def bg(label):
            return page.evaluate("(l) => getComputedStyle([...document.querySelectorAll('.style-row button')].find(b => b.textContent.trim().endsWith(l))).backgroundColor", label)
        sheet_bg = page.evaluate("getComputedStyle(document.querySelector('.sound-sheet')).backgroundColor")
        check('the chosen Classic is filled and not the sheet colour', bg('Classic') != sheet_bg and bg('Classic') != bg('Like people'), f'{bg("Classic")} vs {sheet_bg}')
        check('the other choice is an outline (no fill)', bg('Like people') in ('rgba(0, 0, 0, 0)', 'transparent'), bg('Like people'))
        check('the line under the title says Classic', 'Classic: steady' in page.locator('.style-row').inner_text())
        page.locator('.style-row button:text-is("Like people")').click()
        page.wait_for_timeout(200)
        check('the line under the title follows Like people', 'Like people: plays like' in page.locator('.style-row').inner_text())
        check('the chosen Like people is filled and the other is not', bg('Like people') != sheet_bg and bg('Classic') in ('rgba(0, 0, 0, 0)', 'transparent'))
        page.locator('.style-row button:text-is("Classic")').click()
        page.wait_for_timeout(200)
        check('no page errors', not errors, '; '.join(errors[:3]))
        browser.close()
    failed = results.count(False)
    print(f'{len(results) - failed} of {len(results)} checks passed')
    return 1 if failed else 0


if __name__ == '__main__':
    sys.exit(main())
