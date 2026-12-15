"""Run only the browser checks that match what changed (CODE.md 9q.1).

Usage:
  python3 testbed/run_checks.py                  checks for files changed since the last commit (HEAD)
  python3 testbed/run_checks.py --since origin/main   checks for files changed since a git ref
  python3 testbed/run_checks.py --all            every browser check
  python3 testbed/run_checks.py --dry-run        print the list (and why), run nothing

Each picked script runs in its own process, output in testbed/out/checks/<name>.log.
Exit code 1 if any script fails.

Path to script table (the first row that matches a path wins; a path can pick several scripts):

  path                                                    scripts
  ------------------------------------------------------  -------------------------------------
  node_modules/, dist/, tests/, package.json, .gitignore,
  testbed/run_checks.py,
  *.md outside src/ (CODE.md, DEVLOG.md, ...)             none (unit tests cover tests/)
  server/, testbed/relay_server.ts,
  .github/workflows/server.yml                            none (unit tests cover them; no app screen uses the relay before O2)
  src/rules/, src/session/, build.mjs, testbed/bot.js     all
  src/ai/, src/ui/bots.ts, src/content/catch-phrases.md   solo_check, drawer_check
  src/net/, src/ui/netlobby.ts, netplay.ts, netscreens.ts  lobby_check, netgame_check, netvotes_check, online_check
  src/ui/online.ts                                        online_check, lobby_check
  src/audio/                                              sound_check
  src/pwa/cards/, src/ui/cards.ts, cardfiles.ts,
  carddownload.ts                                         card_check, offline_check
  src/ui/back.ts                                          back_check
  src/pwa/, any file named *offline* or sw.* / sw.ts      offline_check
  other src/ui/ files                                     solo_check, playthrough, drawer_check, flash_check,
                                                          back_check
  testbed/<name>.py                                       that script (solo_check also runs drawer_check)
  anything else                                           all

"all" = every script in ALL_ORDER below.
"""
import argparse
import os
import pathlib
import re
import subprocess
import sys
import time

ROOT = pathlib.Path(__file__).resolve().parent.parent
LOG_DIR = ROOT / 'testbed' / 'out' / 'checks'

# Order used for runs, and the full list for "all".
ALL_ORDER = [
    'solo_check.py',
    'playthrough.py',
    'drawer_check.py',
    'back_check.py',
    'offline_check.py',
    'netvotes_check.py',
    'netgame_check.py',
    'lobby_check.py',
    'online_check.py',
    'sound_check.py',
    # 9al.7 (2.37.1): the checks that were missing from this list (CODE.md 9ak.9)
    'tablet_check.py',
    'popups_check.py',
    'lasttrick_check.py',
    'landscape_check.py',
    'results_check.py',
    'lasttwo_check.py',
    # 9am.3 (2.37.2): ffstop_check.py and react_check.py retired from this list (9bh.E, user 2026-12-02 11:29):
    # they fail now and then on untouched code (the computer turns race the check's taps). Run them by hand.
    # 3.3.2 (CODE.md 9ay.A): pop-ups are not replayed on a redraw
    'flash_check.py',
    # 9bl.E.2 (4.0.0): table styles (Modern pub, Clean modern, Speakeasy): fonts offline, the Settings switch, reload
    'theme_check.py',
    # 9br.A.4 (4.3.0): the theme music files line up with their originals at the loop points
    'music_check.py',
    # 9bs.F.1 (4.4.0): the picture cards: all 324 pictures, each style's hand and card back, the text fallback
    'card_check.py',
    # 9bw.I (5.0.0): the menu motion: the opening, the skip tap, the logo picture, the sheets, the cover, no errors
    'fx_check.py',
]
ALL = set(ALL_ORDER)
PASS_LINE = re.compile(r'checks? (passed|pass)\b')


def scripts_for(path):
    """Return (set of scripts, reason) for one changed path."""
    name = pathlib.PurePosixPath(path).name
    stem = name.split('.')[0]
    if path.startswith(('node_modules/', 'dist/', 'tests/')) or path in ('package.json', '.gitignore', 'testbed/run_checks.py'):
        return set(), 'no browser check'
    if path.endswith('.md') and not path.startswith('src/'):
        return set(), 'docs only'
    if path.startswith(('src/rules/', 'src/session/')) or path in ('build.mjs', 'testbed/bot.js'):
        return set(ALL), 'rules, session or shared test code'
    if path.startswith('src/ai/') or path in ('src/ui/bots.ts', 'src/content/catch-phrases.md'):
        return {'solo_check.py', 'drawer_check.py'}, 'computer players'
    if path.startswith('src/net/') or path in ('src/ui/netlobby.ts', 'src/ui/netplay.ts', 'src/ui/netscreens.ts'):
        return {'lobby_check.py', 'netgame_check.py', 'netvotes_check.py', 'online_check.py'}, 'network'
    if path == 'src/ui/online.ts':
        return {'online_check.py', 'lobby_check.py'}, 'online room screens'
    if path.startswith('src/pwa/music/') or path == 'src/audio/musicfiles.ts' or path.startswith('testbed/tools/'):
        return {'music_check.py'}, 'theme music files and their loop table'
    if path.startswith('src/audio/'):
        return {'sound_check.py'}, 'sound'
    if path.startswith('src/pwa/cards/') or path in ('src/ui/cards.ts', 'src/ui/cardfiles.ts', 'src/ui/carddownload.ts'):
        return {'card_check.py', 'offline_check.py'}, 'card pictures (9bs)'
    if path == 'src/ui/back.ts':
        return {'back_check.py'}, 'back button'
    if path.startswith('src/') and (path.startswith('src/pwa/') or 'offline' in name or stem == 'sw'):
        return {'offline_check.py'}, 'offline / service worker'
    if path in ('src/ui/theme.ts', 'src/ui/styles.css') or path.startswith('src/ui/fonts/'):
        return {'theme_check.py', 'card_check.py', 'solo_check.py', 'playthrough.py', 'drawer_check.py', 'back_check.py', 'flash_check.py'}, 'table style and look (every screen)'
    if path.startswith('src/ui/fx/') or path == 'src/main.ts':
        return {'fx_check.py', 'theme_check.py', 'solo_check.py'}, 'menu motion (9bw)'
    if path.startswith('src/ui/'):
        return {'solo_check.py', 'playthrough.py', 'drawer_check.py', 'back_check.py', 'flash_check.py'}, 'other screens'
    if path == 'testbed/relay_server.ts':
        return {'online_check.py'}, 'online relay stand-in'
    if path.startswith('server/') or path == '.github/workflows/server.yml':
        return set(), 'online relay server: unit tests cover it'
    if path.startswith('testbed/') and path.endswith('.py'):
        if name == 'solo_check.py':
            return {'solo_check.py', 'drawer_check.py'}, 'solo check (drawer imports it)'
        if name in ALL:
            return {name}, 'that check'
        return set(), 'helper script'
    return set(ALL), 'anything else'


def git(*args):
    out = subprocess.run(['git', *args], cwd=ROOT, capture_output=True, text=True)
    if out.returncode != 0:
        sys.exit(f'git {" ".join(args)} failed: {out.stderr.strip()}')
    return [line for line in out.stdout.splitlines() if line.strip()]


def changed_files(since):
    if since:
        files = git('diff', '--name-only', since)
    else:
        files = git('diff', '--name-only', 'HEAD')
    files += git('ls-files', '--others', '--exclude-standard')
    return sorted({f for f in files if not f.startswith('node_modules/')})


def pick(files):
    picked = {}
    for f in files:
        scripts, reason = scripts_for(f)
        for s in scripts:
            picked.setdefault(s, set()).add(reason)
    return picked


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--all', action='store_true', help='run every browser check')
    ap.add_argument('--dry-run', action='store_true', help='print the list, run nothing')
    ap.add_argument('--since', metavar='REF', help='use files changed since a git ref (e.g. origin/main)')
    args = ap.parse_args()

    if args.all:
        picked = {s: {'--all'} for s in ALL}
        files = []
    else:
        files = changed_files(args.since)
        picked = pick(files)
        print(f'{len(files)} changed file(s):')
        for f in files:
            print(f'  {f}  ->  {", ".join(sorted(scripts_for(f)[0])) or "none"}')

    scripts = [s for s in ALL_ORDER if s in picked]
    if not scripts:
        print('No browser checks needed for these changes')
        return 0

    print('\nChecks to run:')
    for s in scripts:
        print(f'  {s}  ({"; ".join(sorted(picked[s]))})')
    if args.dry_run:
        return 0

    build = subprocess.run(['npm', 'run', 'build'], cwd=ROOT, shell=(os.name == 'nt'))
    if build.returncode != 0:
        print('npm run build failed; no checks run')
        return 1

    LOG_DIR.mkdir(parents=True, exist_ok=True)
    results = []
    t_all = time.time()
    for s in scripts:
        t0 = time.time()
        log_path = LOG_DIR / (s.replace('.py', '') + '.log')
        print(f'\nRunning {s} ...', flush=True)
        env = dict(os.environ, PYTHONIOENCODING='utf-8', PYTHONUTF8='1')  # UTF-8 mode: files read without an encoding are UTF-8 (Windows defaults to cp1252)
        with open(log_path, 'w', encoding='utf-8') as log:
            try:
                proc = subprocess.run([sys.executable, str(ROOT / 'testbed' / s)], cwd=ROOT, env=env,
                                      stdout=log, stderr=subprocess.STDOUT, timeout=1800)
                code = proc.returncode
            except subprocess.TimeoutExpired:
                code = -1
                log.write('\nTIMED OUT after 1800 s\n')
        secs = time.time() - t0
        last = ''
        for line in log_path.read_text(encoding='utf-8', errors='replace').splitlines():
            if PASS_LINE.search(line):
                last = line.strip()
        results.append((s, code == 0, secs, last))
        status = 'PASS' if code == 0 else 'FAIL'
        print(f'  {status}  {s}  {secs:.0f} s  {last}', flush=True)

    total = time.time() - t_all
    print('\nSummary:')
    for s, ok, secs, last in results:
        print(f'  {"PASS" if ok else "FAIL"}  {s:<18} {secs:6.0f} s  {last}')
    print(f'Total: {total:.0f} s ({total / 60:.1f} min). Logs in {LOG_DIR}')
    return 0 if all(ok for _, ok, _, _ in results) else 1


if __name__ == '__main__':
    sys.exit(main())
