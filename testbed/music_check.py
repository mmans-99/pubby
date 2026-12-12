"""9br.A.4 (4.3.0): the trimmed theme-music files line up with the originals at their loop points.

For each of the 20 files in src/pwa/music/<set>/<part>.mp3 (made by testbed/tools/encode_music.mjs):
- the file is at least as long as its loop end;
- at the loop start and at the loop end, 4096 samples of the new file, cross-correlated with the original
  (original at startAt + t, new at t), give a best offset of at most 2 ms.
The loop times are read from src/audio/musicfiles.ts and compared with design/music-styles/loops.json.
Both files are decoded in headless Chromium with decodeAudioData (the same decoder the app uses).
Also prints the size of each file.

Needs the 20 originals in a folder (the same names encode_music.mjs reads): give it with --orig <folder>
or the PUBBY_MUSIC_ORIG environment variable. The originals are never committed. Without them the script still
checks the loop table, the file lengths and the sizes, and says clearly that the alignment was NOT checked.

Usage: python3 testbed/music_check.py --orig "<folder>"
"""
import argparse
import json
import os
import pathlib
import re
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from pwbrowser import launch  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parent.parent
MUSIC = ROOT / 'src' / 'pwa' / 'music'
LOOPS = json.loads((ROOT / 'design' / 'music-styles' / 'loops.json').read_text(encoding='utf-8'))
TS = (ROOT / 'src' / 'audio' / 'musicfiles.ts').read_text(encoding='utf-8')
SETS = {'Fireside': 'fireside', '80s': '80s', 'Rock': 'rock', 'Synth': 'synth', 'Techno': 'techno'}
PARTS = {'menu': 'menu', 'playing': 'play', 'ultimate': 'ultimate', 'results': 'results'}
MAX_MS = 2.0
ORIGIN = 'http://music.check'

# Loop table as written in musicfiles.ts: "  fireside: {" / "    menu: { loopStart: 1.000, loopEnd: 2.000, gainDb: -1 },".
TS_LOOPS = {}
_set = None
for line in TS.splitlines():
    m = re.match(r"^  '?([\w0-9]+)'?: \{\s*$", line)
    if m:
        _set = m.group(1)
        continue
    m = re.match(r"^\s+(\w+): \{ loopStart: ([\-\d.]+), loopEnd: ([\-\d.]+), gainDb: ([\-\d.]+) \},?", line)
    if m and _set:
        TS_LOOPS[(_set, m.group(1))] = (float(m.group(2)), float(m.group(3)), float(m.group(4)))

JS = r"""async (jobs) => {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const sr = ctx.sampleRate;
  const dec = async (url) => {
    const r = await fetch(url);
    if (!r.ok) throw new Error(url + ' ' + r.status);
    return await ctx.decodeAudioData(await r.arrayBuffer());
  };
  const mono = (buf) => {
    const n = buf.length, ch = buf.numberOfChannels, m = new Float32Array(n);
    for (let c = 0; c < ch; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) m[i] += d[i] / ch; }
    return m;
  };
  const N = 4096, SEARCH = Math.round(0.05 * sr);
  const best = (a, aPos, b, bPos) => {
    let bestC = -2, bestOff = 0;
    for (let off = -SEARCH; off <= SEARCH; off++) {
      const ia = aPos, ib = bPos + off;
      if (ia < 0 || ib < 0 || ia + N > a.length || ib + N > b.length) continue;
      let xy = 0, xx = 0, yy = 0;
      for (let i = 0; i < N; i++) { const x = a[ia + i], y = b[ib + i]; xy += x * y; xx += x * x; yy += y * y; }
      const c = xy / Math.sqrt(xx * yy + 1e-12);
      if (c > bestC) { bestC = c; bestOff = off; }
    }
    return { corr: bestC, offsetMs: (bestOff / sr) * 1000 };
  };
  const out = [];
  for (const j of jobs) {
    const neu = await dec(j.neu);
    const b = mono(neu);
    const rec = { key: j.key, duration: neu.duration, points: [] };
    const orig = j.orig ? mono(await dec(j.orig)) : null;
    for (const [name, origT, newT] of orig ? [['loopStart', j.startAt + j.loopStart, j.loopStart], ['loopEnd', j.startAt + j.loopEnd, j.loopEnd]] : []) {
      const r = best(orig, Math.round(origT * sr), b, Math.round(newT * sr));
      rec.points.push({ name, ...r });
    }
    out.push(rec);
  }
  return out;
}"""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--orig', default=os.environ.get('PUBBY_MUSIC_ORIG'))
    args = ap.parse_args()
    have_orig = bool(args.orig) and pathlib.Path(args.orig).is_dir()
    orig_dir = pathlib.Path(args.orig) if have_orig else None
    if not have_orig:
        print('NOTE: no originals folder (--orig or PUBBY_MUSIC_ORIG): the loop alignment is NOT checked, only the table, lengths and sizes.')

    jobs = []
    failures = []
    for set_name, set_dir in SETS.items():
        for orig_part, part in PARTS.items():
            L = LOOPS[set_name][orig_part]
            new_path = MUSIC / set_dir / f'{part}.mp3'
            key = f'{set_dir}/{part}'
            size_kb = new_path.stat().st_size / 1024 if new_path.exists() else 0
            if not new_path.exists():
                failures.append(f'{key}: file missing')
                continue
            ls, le = L['loopStart'] - L['startAt'], L['loopEnd'] - L['startAt']
            t = TS_LOOPS.get((set_dir, part))
            if t is None or abs(t[0] - round(ls, 3)) > 0.0005 or abs(t[1] - round(le, 3)) > 0.0005:
                failures.append(f'{key}: musicfiles.ts loop {t} does not match loops.json ({round(ls, 3)}, {round(le, 3)})')
            jobs.append({
                'key': key, 'size_kb': size_kb, 'startAt': L['startAt'],
                'loopStart': ls, 'loopEnd': le,
                'orig': f'{ORIGIN}/orig/{set_dir}-{orig_part}.mp3' if have_orig else None,
                'neu': f'{ORIGIN}/new/{set_dir}/{part}.mp3',
            })

    def route(r):
        url = r.request.url
        if url.startswith(f'{ORIGIN}/orig/'):
            name = url.split('/orig/')[1]
            return r.fulfill(path=str(orig_dir / name), content_type='audio/mpeg') if orig_dir else r.fulfill(status=404)
        if url.startswith(f'{ORIGIN}/new/'):
            return r.fulfill(path=str(MUSIC / url.split('/new/')[1]), content_type='audio/mpeg')
        return r.fulfill(status=200, content_type='text/html', body='<!doctype html><title>music check</title>')

    total_kb = 0
    with sync_playwright() as p:
        browser = launch(p)
        page = browser.new_page()
        page.route(f'{ORIGIN}/**', route)
        page.goto(f'{ORIGIN}/index.html')
        results = page.evaluate(JS, [{k: v for k, v in j.items() if k != 'size_kb'} for j in jobs])
        browser.close()

    print(f"{'file':<16}{'KB':>7}  {'loop start':>24}  {'loop end':>24}")
    for j, rec in zip(jobs, results):
        total_kb += j['size_kb']
        cells = []
        for pt in rec['points']:
            ok = abs(pt['offsetMs']) <= MAX_MS
            cells.append(f"{pt['offsetMs']:+.2f} ms corr {pt['corr']:.3f}{'' if ok else ' FAIL'}")
            if not ok:
                failures.append(f"{rec['key']} {pt['name']}: best offset {pt['offsetMs']:+.2f} ms")
        if not cells:
            cells = ['not checked', 'not checked']
        if rec['duration'] < j['loopEnd']:
            failures.append(f"{rec['key']}: file is {rec['duration']:.3f} s, shorter than loop end {j['loopEnd']:.3f}")
        print(f"{rec['key']:<16}{j['size_kb']:>7.0f}  {cells[0]:>24}  {cells[1]:>24}")
    print(f'total {total_kb / 1024:.2f} MB in src/pwa/music (20 files)')
    if failures:
        print('\nFAILURES:')
        for f in failures:
            print('  ' + f)
        print(f'{len(failures)} failure(s)')
        return 1
    if have_orig:
        print(f'music_check: {len(jobs)} files, all loop points within {MAX_MS} ms')
    else:
        print(f'music_check: {len(jobs)} files, table and lengths OK; loop alignment NOT checked (no originals)')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
