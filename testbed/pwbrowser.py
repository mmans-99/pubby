"""One place for the browser every check uses (CODE.md 9bl.G.6).

On Linux the checks use /usr/bin/google-chrome when it is there. On Windows (or any PC
without it) they use the Chromium that Playwright installs. Screenshots go to
testbed/shots/ (git-ignored), not /tmp.
"""
import os
import pathlib

SHOTS = str(pathlib.Path(__file__).resolve().parent / 'shots')
os.makedirs(SHOTS, exist_ok=True)
SYSTEM_CHROME = '/usr/bin/google-chrome'


def launch(playwright, **kwargs):
    """Launch Chromium. Drops the Linux-only executable_path when that file is missing."""
    exe = kwargs.pop('executable_path', None)
    if exe and os.path.exists(exe):
        return playwright.chromium.launch(executable_path=exe, **kwargs)
    if os.path.exists(SYSTEM_CHROME):
        return playwright.chromium.launch(executable_path=SYSTEM_CHROME, **kwargs)
    return playwright.chromium.launch(**kwargs)
