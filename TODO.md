# TODO — Pubby

Status key: `[ ]` not started, `[~]` in progress, `[!]` blocked on a decision. Live version: 5.3.2 (2026-12-17).

Open work only. When a task is done, move its line to `docs/archive/todo/done.md` (newest first) and note it in `DEVLOG.md`. The full list up to 2026-12-16, finished items included, is in `docs/archive/todo/TODO-to-2026-12-16.md`.

## Now: 5.x (splash, animations; `docs/archive/project/12aq.md`, plans `docs/archive/code/9bw.md` and `9bx.md`)

- [ ] Live test with friends, Nearby and Online: last place, winner, HAHAHA! and the Ultimate intro in step on every phone; shuffle and deal in step; join link (short opening); the sweep on leaving; the menu logo after a long time in the background.
- [ ] Bangers licence file (OFL) into `src/ui/fonts/`.
- [ ] Carry on shuffle: the plan says it should reshuffle, the game does not.
- [ ] "Show all pop-ups": buttons for the new scenes (later build).

## On hold: play styles re-tune (4.6.0, `CODE.md` 9bu, `PROJECT.md` 12ap)

- [!] Waits for more recorded games (user 2026-12-14). Then: Opus re-runs the numbers and updates 9bu, user approves, Haiku builds, arena gates (9bu.D.3), test build, phone test, push.

## Separate: Pubby Run (single-player roguelite, branch `roguelite` only; the main game stays as it is)

- [ ] Open questions from prototype 0.1: give high cards a job; what losing by a higher last card costs; enemy balance.
- [!] The TypeScript source and the written plan (9bv) were never pushed; only the built test page is saved (`proto/run/` on that branch).

## Checks and test scripts to fix

- [ ] `fx_check.py`: start the Stats, Skip, Ultimate and slap parts from a saved game (they run out of time); expect four test buttons; wait for "You came 1st!" to close before the Stats-under-a-slap pictures. `run_checks.py` must build with `PUBBY_TEST=1`.
- [ ] `playthrough.py` waits for a "New game" button that is gone.
- [ ] `style_check.py` is out of date since 4.2.0 (looks for `.style-row`).
- [ ] `sound_check.py` "menu music on the setup screen" was late with 4.4.0; `netvotes_check.py` page-error check saw failed loads (both passed or not rerun since: check first).
- [ ] `npm run test:all` fails on Windows cmd (workaround in `CLAUDE.md`, Checks).
- [ ] `testbed/recording_stats.py` and arena `--people-from`: never built (needs a design choice, Opus; plan 9bb.E).

## Offline checks on the live app

- [ ] Open once online, then flight mode: every style's cards and every music set work (plans 9br.G.3, 9bs, 9bq).

## Looks

- [ ] Speakeasy turn name (gold on the gold glow) is hard to read on iPad.
- [ ] Classic contrast: HAHAHA! purple on green, YES / NO white text, red on the gold turn label.
- [ ] Accessibility pass (contrast, tap targets, screen reader labels).

## Multiplayer

- [ ] Rejoin a Nearby (QR) game after a real drop (Phase 4 slice 4). Online rejoin is built (2.38.0).
- [ ] Playtest with 2 to 8 devices.
- [ ] Parked until it happens again: the deal stops while messages are sent (online, a computer dealing; plan 9ap Part F).

## Computer players

- [ ] Slice E: people and computer players on one phone.
- [ ] Rival tie-break for follow cards (only leads are built; plan 9at.4).

## Small

- [ ] Quick rules: one line on random seats (`PROJECT.md` 12af).
- [ ] User adds more catch-phrases to `src/content/`.
- [ ] Watch: a card or suit symbol once drew as a solid box (2026-11-14, never reproduced). Fix only if it comes back.
- [ ] Optional music: better-sounding version of one mock-up set (`design/music-board/`; details in the archived TODO, "Music").

## Before any public release

- [ ] Licences: credit FluidR3 if the mock-up sets are used, drum samples, Google's terms for Gemini-made music, the Street Fighter sounds (plans 9bj, 9bk).

## Later: accounts and sync (Phase 6, not v1)

- [ ] Decide between local profiles only and hosted sign-in (`CODE.md` 6b). If chosen: sign-in, cloud sync of profile history, privacy policy.

## Later: Android app on Google Play (Phase 7, `PROJECT.md` 12q, `CODE.md` 9ae; not started)

- [ ] First: Nearby rejoin, slice E, accessibility pass, pending phone tests.
- [ ] User decides: Capacitor or Trusted Web Activity; store name and title; app id; tip button or nothing. Check the name "Pubby" is free.
- [ ] Then the steps in `CODE.md` 9ae.1 to 9ae.5: app changes, signed build, privacy policy and store listing, developer account, 14-day closed test, release, marketing. iPhone later if wanted.

## Older phone checklists never ticked off

Versions 2.36 to 3.10 were each followed by newer ones the user tested, so these are probably fine, but nobody recorded a pass: 9aj.7 (8 to 12), 9am, 9an.12, 9ao.4, 9ap.7, 9aq.7, 9ar.4, 9as.5, 9at.6, 9ay.J, 9az.6, 9ba.G, 9bb.H, 9bc.G, 9bd.F (1, 2, 4), 9be, 9bf.E, 9bg.D, 9bi.G. Each is in `docs/archive/code/`.
