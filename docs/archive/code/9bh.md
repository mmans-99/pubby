## 9bh. Faster checks (PLAN, Opus, user 2026-12-02 07:38 to 07:52; written for Haiku; build **before 9be**; no app change, so no new version; APPROVED 07:52)

**User:** "The tests that are undertaken when coding, can you review if they're all necessary and whether it can be made more efficient? Does it need to be after every small change?" Answer approved: "That all sounds fine" and "Push it".

**Measured 2026-12-02 (this 2-core machine, 5c541d7):** `npm run check` 9 s. `npm test` 836 tests in **9.4 minutes**. Nine tests take 505 s of the 545 s of test time; the other 827 take about 40 s together:
| Test | File | Time |
|---|---|---|
| 200 whole games with random seats every round | `tests/session/seating.test.ts` | 210 s |
| fair play: grudges | `tests/ai/fairplay.test.ts` | 82 s |
| fair play: trust | `tests/ai/fairplay.test.ts` | 78 s |
| fair play: reading | `tests/ai/fairplay.test.ts` | 27 s |
| fair play: Like people | `tests/ai/fairplay.test.ts` | 23 s |
| fair play: base | `tests/ai/fairplay.test.ts` | 23 s |
| real 8-player recording size | `tests/session/recording.test.ts` | 22 s |
| 200 bot games, forfeits only in the last two | `tests/ai/forfeit.test.ts` | 20 s |
| every move legal in whole games | `tests/ai/decide.test.ts` | 20 s |

### 9bh.A Two test sets (`package.json`, the nine tests above)
1. Mark the heavy tests slow: `const slow = !process.env.PUBBY_SLOW;` and `test(name, { skip: slow && 'slow (npm run test:slow)' }, ...)`, or move them to `*.slow.test.ts` files. Pick one way and use it for all of them.
2. Scripts: `"test": "tsx --test \"tests/**/*.test.ts\""` (fast set; target under 1 minute here), `"test:slow": "PUBBY_SLOW=1 tsx --test \"tests/**/*.test.ts\""` (everything), `"test:all"` the same as `test:slow`.
3. CI (`.github/workflows/pages.yml`) runs `npm run test:all`, so nothing goes live untested.

### 9bh.B Trim the slow tests (same coverage, less repetition)
**Status (Haiku, 2026-12-02):** items 1 to 5 done. Shared games in `tests/ai/sharedgames.ts`: the 200 fair-play positions (item 2) and the bot games for forfeit, decide and seen (item 3, 64 games, checked as played). Node runs each test file in its own process, so the bot games are cached on disk in the temp folder under a key made from `src/` and `tests/ai/*.ts` (any code change gives a new key). Measured: fair-play five 6 s; the forfeit, decide and seen files together 37 s; `npm run test:all` 2 min 25 s (837 of 837 pass).
1. `seating.test.ts`, random seats every round: 200 games → **30** (3, 5 and 8 players, 10 each). Keep the checks (no refused or crashed moves, new table each round).
2. `fairplay.test.ts`: the five versions (base, Like people, trust, reading, grudges) share **one set of 200 positions** (made once). For each position, check each version gives the same move (and readout, think time) whatever the hidden cards are. The five test names can stay; they read the shared positions. Target: under 60 s for all five.
3. `forfeit.test.ts`, `decide.test.ts` and `seen.test.ts` whole-game tests: play one shared set of bot games (cache in a helper module, e.g. `tests/ai/sharedgames.ts`) and run their checks on it. Keep the player counts (2, 3, 5, 8) and levels. Total games: about 60, not 200 + per-test games.
4. `recording.test.ts`, 8-player size: keep it, but in the slow set only.
5. After A and B: `npm test` (fast) under 1 minute; `npm run test:all` under 3 minutes. Write both times in DEVLOG. If a trim makes any test fail that passed before, stop and switch to Opus.

### 9bh.C No GitHub build for notes-only pushes (`.github/workflows/pages.yml`)
1. `on: push: branches: [main]` gets `paths-ignore: ['**.md', 'testbed/recordings/**', 'testbed/**.py']`. `workflow_dispatch` stays. A push with any app, test or build file still runs everything.
2. Check after the push: GitHub Actions shows no Pages run for a notes-only commit (the user can look, or `gh run list` if it works here).

### 9bh.D Arena rule (no code; working rule)
1. Run the arena only when the way computers choose cards changes (`src/ai/moves.ts`, `eval.ts`, `search.ts`, `sample.ts`, `people.ts` card logic, `lasttwo.ts`, `read.ts`, `trust.ts`). Not for reactions, phrases, timing, pop-ups or screens.
2. One run: `npx tsx testbed/ai_arena.ts --games 600 --players 5 --levels <new>,<old> --rotate`. It is a report, not a gate. Stop and switch to Opus only if the new version is worse by more than 0.05 places.
3. Never 2000 games or `--bars` unless the user asks for it.
4. For the planned builds: 9be (3.8.1) one run; 9bf (3.9.0) one run (for 9bf.C payback); 9bg (3.10.0) none.

### 9bh.E Browser checks (working rule, plus the flaky four)
**Status (Haiku, 2026-12-02, run on `main`, 3 times each):** lasttwo 3 of 3 pass. **react** (`react_check.py`): fixed the fixed 300 ms wait (now waits until the boxes stop moving), taps away pop-ups before measuring, waits for the table; still fails about 1 run in 4, because the app's own computer turns keep running while the check advances the fake clock, so a pop-up or the results screen can replace the table mid-check. **ffstop** fails 1 run in 3 (a click is blocked by a pop-up overlay). **lasttrick** fails every 4-player run: after the last trick the results screen shows with no round-over pop-up, which `PROJECT.md` (the last-trick rule) describes; Opus checked it (2026-12-02 11:30): **not an app bug.** That round ends on a slap, and a round-ending slap shows its SLAP! pop-up with the "Round over · X came last" line *before* the trick waits for the tap (section 6, end-of-trick animation; 2.39 merged the round end into SLAP!). The check only looked after the tap. Fixed the check to accept the round-over pop-up before the tap (slap) or after it: 3 of 3 pass.
**Decided (user 2026-12-02 11:29):** react_check.py and ffstop_check.py taken out of `run_checks.py` (run by hand only); lasttrick_check.py fixed and kept; lasttwo_check.py unchanged (passes). Retire or keep: the user's decision (item 2 would retire them after 30 minutes).
1. Run browser checks **once per build**, just before the test build, with `python3 testbed/run_checks.py --since origin/main` (only the screens touched). Not after each step.
2. `react_check.py`, `lasttrick_check.py`, `lasttwo_check.py`, `ffstop_check.py` have failed on untouched code in several builds (DEVLOG 3.2.2, 3.2.3, 3.5.0). Run each 3 times on `main`. If it fails at least once, fix the check (not the app) so it waits on the real screen state instead of a fixed time. If it cannot be fixed in about 30 minutes, take it out of `run_checks.py` and list it in DEVLOG as retired. Never rerun a failing check more than once in a build.

### 9bh.F What runs when (replaces 9o.4)
- **After each small step:** only the test files for what changed (`npx tsx --test tests/ai/react.test.ts`) and `npm run check` if types may have changed. Nothing else.
- **Before the test build:** `npm run check`, `npm test` (fast set), `run_checks.py --since origin/main`, and one 600-game arena run if 9bh.D item 1 applies.
- **Before asking to push:** `npm run test:all` once (under 3 minutes).
- **Never run two heavy jobs at once** (arena, browser checks, `test:all`).

### 9bh.G Docs
No version change (no app change). The five MD files: CODE.md section 8 Testing and 9o.4 point to 9bh.F; CLAUDE.md gets the short "Checks" section (already added with this plan); TODO; DEVLOG with the before and after times. Push on "push", then build 9be.
