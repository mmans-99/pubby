/**
 * CODE.md 9ax.4 (3.3.1): AI recordings share as .txt, Save to phone, the 14-day bin.
 * The share API is stubbed with Chromium's real file rule: canShare is true only when every file
 * name ends in an allowed extension, so .json is refused (as on Android Chrome).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Recording } from '../../src/session/recording.ts';
import { recordingFiles, recordingFileNames, shareFiles, type ShareApi } from '../../src/ui/recordshare.ts';
import {
  BIN_DAYS, MAX_BYTES, MAX_GAMES, binRows, binnedGames, expiredIds, keepUntilIso, liveGames,
  overLimitIds, restoreRows, summarize, type StoredGame,
} from '../../src/ui/recordstore.ts';

const DAY = 24 * 60 * 60 * 1000;
const T0 = Date.UTC(2026, 10, 23, 9, 0, 0);
const T0_ISO = new Date(T0).toISOString();

/** Chromium's rule on Android: only allowlisted extensions can be shared. .json is not on it. */
const CHROMIUM_ALLOWED = ['.txt', '.csv', '.pdf', '.png', '.jpg'];
const chromiumCanShare = ({ files }: { files: File[] }): boolean =>
  files.length > 0 && files.every((f) => CHROMIUM_ALLOWED.some((ext) => f.name.toLowerCase().endsWith(ext)));

const game = { format: 1, recordedAt: T0_ISO } as unknown as Recording;

/** A stub share API that records its calls; `result` decides what share() does. */
function stub(opts: { canShare?: (d: { files: File[] }) => boolean; result?: () => Promise<void> }) {
  const calls: { files: File[]; title: string }[] = [];
  const api: ShareApi = {
    canShare: opts.canShare ?? chromiumCanShare,
    share: (data) => {
      calls.push(data);
      return opts.result ? opts.result() : Promise.resolve();
    },
  };
  return { api, calls };
}

const abort = () => Promise.reject(new DOMException('closed', 'AbortError'));
const notAllowed = () => Promise.reject(new DOMException('not allowed', 'NotAllowedError'));

// ---------------------------------------------------------------------------
// Files and names
// ---------------------------------------------------------------------------

test('share files are .txt with type text/plain and the day in the name', () => {
  const [file] = recordingFiles([game], '2026-11-23');
  assert.ok(file);
  assert.equal(file.name, 'pubby-recordings-2026-11-23.txt');
  assert.equal(file.type, 'text/plain');
});

test('split games are named part1.txt, part2.txt, …', () => {
  assert.deepEqual(recordingFileNames('2026-11-23', 2), [
    'pubby-recordings-2026-11-23-part1.txt',
    'pubby-recordings-2026-11-23-part2.txt',
  ]);
});

test('our files pass Chromium’s share rule; a .json file does not', () => {
  const [file] = recordingFiles([game], '2026-11-23');
  assert.ok(file);
  assert.equal(chromiumCanShare({ files: [file] }), true);
  const json = new File(['{}'], 'pubby-recordings-2026-11-23.json', { type: 'application/json' });
  assert.equal(chromiumCanShare({ files: [json] }), false, 'the old 3.3.0 name is refused');
});

test('npm run recordings accepts a .txt file', () => {
  const dir = mkdtempSync(join(tmpdir(), 'pubby-rec-'));
  const path = join(dir, 'pubby-recordings-2026-11-23.txt');
  writeFileSync(path, '{"format":1,"games":[]}');
  const here = dirname(fileURLToPath(import.meta.url));
  const script = join(here, '..', '..', 'testbed', 'recordings_check.ts');
  const run = spawnSync(process.execPath, ['--import', 'tsx', script, path], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr || run.stdout);
});

// ---------------------------------------------------------------------------
// Share outcomes (9ax.1)
// ---------------------------------------------------------------------------

test('share resolves → shared, with the files and the title', async () => {
  const files = recordingFiles([game], '2026-11-23');
  const { api, calls } = stub({});
  assert.equal(await shareFiles(files, api), 'shared');
  assert.equal(calls.length, 1);
  assert.equal(calls[0]?.files[0]?.name, 'pubby-recordings-2026-11-23.txt');
  assert.equal(calls[0]?.title, 'Pubby AI recordings');
});

test('the share call runs before any await, so it stays inside the tap', () => {
  const files = recordingFiles([game], '2026-11-23');
  const { api, calls } = stub({});
  void shareFiles(files, api); // not awaited
  assert.equal(calls.length, 1, 'navigator.share was called synchronously');
});

test('player closes the share menu → cancelled', async () => {
  const files = recordingFiles([game], '2026-11-23');
  const { api } = stub({ result: abort });
  assert.equal(await shareFiles(files, api), 'cancelled');
});

test('NotAllowedError → failed', async () => {
  const files = recordingFiles([game], '2026-11-23');
  const { api } = stub({ result: notAllowed });
  assert.equal(await shareFiles(files, api), 'failed');
});

test('canShare false → failed, and share is never called', async () => {
  const files = recordingFiles([game], '2026-11-23');
  const { api, calls } = stub({ canShare: () => false });
  assert.equal(await shareFiles(files, api), 'failed');
  assert.equal(calls.length, 0);
});

test('canShare throws → failed, and share is never called', async () => {
  const files = recordingFiles([game], '2026-11-23');
  const { api, calls } = stub({ canShare: () => { throw new Error('nope'); } });
  assert.equal(await shareFiles(files, api), 'failed');
  assert.equal(calls.length, 0);
});

test('a .json share is refused, so it never opens a menu', async () => {
  const json = new File(['{}'], 'pubby-recordings-2026-11-23.json', { type: 'application/json' });
  const { api, calls } = stub({});
  assert.equal(await shareFiles([json], api), 'failed');
  assert.equal(calls.length, 0);
});

// ---------------------------------------------------------------------------
// The 14-day bin (9ax.3)
// ---------------------------------------------------------------------------

/** A stored row. `deletedAt` is set only when given. */
function row(i: number, bytes = 1000, savedOffsetMin = i, deletedAt: string | null = null): StoredGame {
  return {
    id: `g${i}`,
    savedAt: new Date(T0 + savedOffsetMin * 60_000).toISOString(),
    bytes,
    rec: { ...game, id: `g${i}` } as Recording,
    deletedAt,
  };
}

test('rows from 3.3.0 (no deletedAt field) read as 20 live games', () => {
  const old = Array.from({ length: 20 }, (_, i) => {
    const { deletedAt: _ignored, ...rest } = row(i);
    return rest as StoredGame;
  });
  assert.equal(liveGames(old).length, 20);
  assert.equal(summarize(old).count, 20);
  assert.equal(summarize(old).binned, 0);
});

test('delete moves games to the bin: hidden from the count, restore brings them back byte for byte', () => {
  const rows = Array.from({ length: 20 }, (_, i) => row(i));
  const binned = binRows(rows, T0_ISO);
  assert.equal(summarize(binned).count, 0, 'the count shows live games only');
  assert.equal(summarize(binned).binned, 20);
  const back = restoreRows(binned);
  assert.deepEqual(back, rows, 'restore gives back the same rows');
});

test('the bin says when the games are removed for real: 14 days after deletion', () => {
  const binned = binRows([row(0)], T0_ISO);
  assert.equal(summarize(binned).keepUntil, new Date(T0 + BIN_DAYS * DAY).toISOString());
  assert.equal(keepUntilIso(T0_ISO), new Date(T0 + BIN_DAYS * DAY).toISOString());
});

test('a game is kept at 13 days in the bin and removed at 14 and at 15', () => {
  const binned = binRows([row(0)], T0_ISO);
  assert.deepEqual(expiredIds(binned, T0 + 13 * DAY), []);
  assert.deepEqual(expiredIds(binned, T0 + BIN_DAYS * DAY), ['g0']);
  assert.deepEqual(expiredIds(binned, T0 + 15 * DAY), ['g0']);
});

test('live games never expire', () => {
  assert.deepEqual(expiredIds([row(0)], T0 + 400 * DAY), []);
});

test('the game cap drops binned games first, then the oldest live games', () => {
  const live = Array.from({ length: 150 }, (_, i) => row(i, 1000, i));
  const bin = Array.from({ length: 60 }, (_, i) => row(1000 + i, 1000, i, new Date(T0 + i * 60_000).toISOString()));
  const drop = overLimitIds([...live, ...bin]);
  assert.equal(drop.length, 10, '210 games, cap 200: ten go');
  assert.ok(drop.every((id) => id.startsWith('g10')), 'all ten are binned games');
  assert.deepEqual(drop, bin.slice(0, 10).map((g) => g.id), 'the earliest-deleted go first');
});

test('the game cap stops at the limit: nothing is dropped under it', () => {
  const rows = Array.from({ length: MAX_GAMES }, (_, i) => row(i));
  assert.deepEqual(overLimitIds(rows), []);
});

test('the byte cap drops binned games first, then the oldest live game', () => {
  const big = 8 * 1024 * 1024;
  const rows = [
    row(0, big, 0),
    row(1, big, 1),
    row(2, big, 2),
    row(3, 1024 * 1024, 3, new Date(T0).toISOString()),
  ];
  // 25 MB in all: the binned 1 MB goes first (24 MB, still over), then the oldest live game.
  assert.ok(rows.reduce((n, g) => n + g.bytes, 0) > MAX_BYTES);
  assert.deepEqual(overLimitIds(rows), ['g3', 'g0']);
});

test('binned games stay separate from live ones in the summary and lists', () => {
  const rows = [row(0), row(1, 1000, 1, new Date(T0).toISOString())];
  assert.deepEqual(liveGames(rows).map((g) => g.id), ['g0']);
  assert.deepEqual(binnedGames(rows).map((g) => g.id), ['g1']);
});
