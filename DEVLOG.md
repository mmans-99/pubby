# DEVLOG — Pubby

Newest entries at the top. One entry per session, added before each commit. Older entries: `docs/archive/devlog/` (one file per month).

## 2026-12-17 (Haiku, build of the quick rules fix) — 5.3.2, pushed to main
- `src/content/quick-rules.md`: "Deal again?" now reads "(one vote per round)" instead of "(once per deal: ...)".
- Why: the game allows one "Deal again?" vote per round since 2.38.2 (`PROJECT.md` 2a). The quick rules still said once per deal.
- `package.json` 5.3.1 -> 5.3.2. `TODO.md` item moved to new `docs/archive/todo/done.md`.
- Checks: `npm run check` passed (no errors). `npm test`: 995 tests, 982 pass, 0 fail, 13 skipped. `npm run build` (normal, no `PUBBY_TEST`) passed; `dist/index.html` contains "one vote per round" and not "once per deal: if it passes".
- Also fixed (user approved, 2026-12-17 08:41): `src/content/quick-rules.md` line 65 "Votes happen before a round (reshuffle, once per deal)" now says "once per round", the same fix as line 32. Checks rerun after it, same results.
- Opus review: first line seen on screen in the built app. `run_checks.py` not run (text only). User approved the push (08:41).

## 2026-12-17 (Opus) — Haiku helpers in every chat (docs only, still 5.3.1)
- User (08:34): stay on Opus and let it use Haiku helpers for small jobs too, instead of being told to switch. `CLAUDE.md` changed; the old lines are in `docs/archive/old-headers.md`.
- Log entries of 2026-12-16 moved to `docs/archive/devlog/2026-12.md`. `PROJECT.md`, `CODE.md` and `TODO.md` checked, no change needed.
