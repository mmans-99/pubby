## 9ax. Fix sharing AI recordings, and never lose them (PLAN, Opus, user 2026-11-23 07:36; APPROVED 07:36; BUILT 3.3.1, pushed to `main`; written for Haiku)

**What went wrong (user, 2026-11-23, Galaxy S25 Ultra, Chrome/installed app, 3.3.0):** 20 recorded games. Tapped Share recordings: no share menu opened. Then the recordings were gone. Cause, from the code:
1. Chrome only shares files whose extension is on its allowlist (pictures, audio, video, PDF and some text types such as `.txt`, `.csv`). `.json` / `application/json` is **not** on it, so `navigator.canShare({ files })` is false on Android Chrome. `shareRecordings` then falls to `shareCsv`, which also fails `canShare` and shows the text sheet; it never opens a share menu.
2. `shareRecordings` then calls `setLastShared` and `update({ recordAsk })` **whatever happened** (fallback shown, or any error other than `AbortError`, e.g. `NotAllowedError`). So "Delete the shared recordings from this phone?" appears although nothing was shared, and Delete wipes the store with `clear()` at once. Nothing can be undone.
3. The share runs after two IndexedDB awaits; on a slow phone the tap's user activation can run out before `navigator.share` (`NotAllowedError`), which also lands in point 2.

**Rules for this build:** a recording must never leave the phone's store unless the user asked to delete it AND it can still be brought back for 14 days. "Shared" is only said when the share menu really opened and the user picked an app (promise resolved).

### 9ax.1 Share as `.txt` (`src/ui/recordings.ts`)
- File name `pubby-recordings-YYYY-MM-DD.txt` (parts `…-part1.txt`, …), MIME `text/plain`. The content is unchanged (`{ format: 1, games: [...] }` JSON). `npm run recordings -- <file>` must accept `.txt` and `.json` (it reads the text either way; add a test).
- **Build the files on the first tap** ("Tap again to share" arms it): read the store and make the `File` objects then, keep them in a module variable with the count. The second tap calls `navigator.share` straight away with no `await` before it. If the arm is cancelled or the screen closes, drop the files.
- Outcome handling, one function `shareFiles(files): Promise<'shared' | 'cancelled' | 'failed'>`:
  - `canShare` false or missing → `'failed'` (no call to share).
  - share resolves → `'shared'`.
  - `AbortError` → `'cancelled'`.
  - any other error → `'failed'`.
- `'shared'`: `setLastShared(count)`; note "Shared 20 games. They are still on this phone." No delete question (remove `recordAsk` and its UI; the user deletes with the Delete button when they choose).
- `'cancelled'`: nothing changes, no note.
- `'failed'`: note "This phone would not open the share menu. Use Save to phone instead." Nothing else changes. **Do not** fall back to `shareCsv` / the CSV text sheet for recordings.

### 9ax.2 Save to phone (download)
- New button **Save to phone** in the AI recordings row, next to Share. One tap: builds the same `.txt` file(s) and downloads each with a Blob URL and `<a download>` (as `csvSheetLayer` does), part files one after another with a short gap. Note after: "Saved to Downloads: pubby-recordings-2026-11-23.txt. In a Claude chat, tap + then Files to attach it." Set `Last shared` too ("Last saved or shared: …").
- Works in the browser and the installed app (Android Chrome puts it in Downloads; iPad Safari offers it in Files).

### 9ax.3 Delete can be undone for 14 days (`src/ui/recordstore.ts`)
- Add a field `deletedAt: string | null` to stored games (default null; older rows without it count as null, no store version change needed, or bump the IndexedDB version with an upgrade that keeps every row).
- **Delete recordings** (still two taps) sets `deletedAt = now` on every game instead of `clear()`. Counts, share and save use only games with `deletedAt === null`.
- When any games are in the bin, the row shows "20 deleted games kept until 7 Dec" with a **Restore** button (one tap, sets `deletedAt` back to null, note "Restored 20 games").
- Games in the bin longer than 14 days are removed for real when the store is opened. The 200-game / 20 MB cap removes binned games first, oldest first, before any live game.
- Text under the Delete button when armed: "Tap again to delete. You can restore them for 14 days."

### 9ax.4 Tests (must all pass; this is what "make sure it works" means)
- Unit `tests/ui/recordshare.test.ts` (or under `tests/session` if UI tests live there), with `navigator.canShare` / `share` stubbed to **Chromium's real rule**: `canShare` true only when every file name ends in an allowed extension (use at least `.txt .csv .pdf .png .jpg` allowed, `.json` refused):
  1. Our files pass that `canShare` (name ends `.txt`, type `text/plain`).
  2. share resolves → `'shared'`, Last shared set, store untouched, no delete question state exists.
  3. `AbortError` → `'cancelled'`, Last shared not set, store untouched.
  4. `NotAllowedError` → `'failed'`, note shown, store untouched.
  5. `canShare` false → `'failed'`, share never called, store untouched.
  6. Delete: games hidden from count, Restore brings all back byte for byte; 15 days later (fake clock) they are gone; the cap drops binned games first.
  7. A store written by 3.3.0 (rows without `deletedAt`) reads as 20 live games.
- Browser `testbed/record_check.py`, new phase "android share" with an init script that installs the Chromium-rule stub (`.json` refused): play a two-person game to the end, tap Share twice: the stub's share is called with one `.txt` file; its text runs through `npm run recordings`: OK; the row still shows 1 game. Then a phase where share rejects with `NotAllowedError`: note shown, still 1 game. Then Save to phone: the download (Playwright `expect_download`) is a `.txt` that the checker reads: OK. Then Delete twice: row shows the bin line; Restore: 1 game again.
- Also run the existing record_check phases and `online_check.py --only i`.
- `npm run check`, `npm test`, `npm run build`, `python3 testbed/run_checks.py --since origin/main`.

### 9ax.5 Version and docs
- Version **3.3.1**. Five MD files: `PROJECT.md` "Recording games for AI tuning" section gets the new share/save/restore wording; TODO; DEVLOG with numbers. Local commit, then a test build link for the user. Push to `main` only when the user says "push". Then carry on with 3.4.0 (9at.3).

### 9ax.6 Phone checklist (user, Android first)
1. Settings: recording switch still on after the update; Past games → AI recordings still shows the games recorded since this morning (none were lost by the update).
2. Tap Share recordings, then Tap again to share: the Android share menu opens within a second. Pick Claude (or Drive). The file name ends `.txt`. The row still shows the same number of games; "Last shared" shows today.
3. Open the share menu again and back out without picking: nothing changes, no note.
4. Save to phone: a note says it went to Downloads; the file is in the Files app → Downloads.
5. Attach the file in this Claude project chat: Opus runs the checker and replies "OK" for each game.
6. Delete recordings (two taps): the bin line appears with a date 14 days ahead. Restore: all games back.
7. (iPad, if handy) Share opens the iPad share sheet; Save to phone offers to save in Files.

**9ax built notes (3.3.1, 2026-11-23, Haiku, pushed to `main` on the user's "push"):** 9ax.1 `src/ui/recordshare.ts` (new, no DOM: `recordingFiles`, `shareFiles` returning `shared` / `cancelled` / `failed`, the share call made with no `await` before it); `src/ui/recordings.ts` (two taps build the files on the first tap; `.txt`; no fallback to the text sheet; "Shared N games" only on a real share; the delete question removed). 9ax.2 Save to phone (Blob download, parts 400 ms apart; note "Saved to Downloads: …"; sets Last saved or shared). 9ax.3 `src/ui/recordstore.ts`: `deletedAt` on each game (rows from 3.3.0 read as live, IndexedDB version unchanged); Delete moves to the bin; Restore; expiry at 14 days, checked when the store opens; the 200-game / 20 MB cap drops binned games first. Pure rules are exported for the tests. Removed `recordAsk` from `store.ts` and `app.ts`. **Deviations:** none from the plan's rules; the row label is "Last saved or shared" (the plan allowed either wording). `testbed/recordings_check.ts` only changed its usage text (it reads any text file). `testbed/record_check.py` now runs the Chromium-rule stub and the rejected-share, Save to phone, bin and Restore steps, and its last check reads "1 game recorded" (the restored game stays). **Numbers:** `npm run check` clean; `npm test` 721 of 721 (701 before, 20 new in `tests/ui/recordshare.test.ts`); `npm run build` OK (`index.html` 470.1 KB); `testbed/record_check.py` 26 of 26; `testbed/online_check.py --only i` 9 of 9; `testbed/run_checks.py --since origin/main`: 15 of 18 passed. The three failures (`lasttrick_check` 20 of 21, `netgame_check` 96 of 97, `react_check` timeout on `.react-inline`) fail in the same places on the unmodified 8c83ae0 build (checked in a temporary worktree, removed), so they are not from 3.3.1 and are left for a separate fix.
