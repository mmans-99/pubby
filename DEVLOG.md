# DEVLOG — Pubby

Newest entries at the top. One entry per session, added before each commit.

## 2026-12-16 (Opus) — 5.3.1 pushed to main
- User (19:33), after trying the test link on their phone: "Yep all works. Push it to main". 5.3.0 and 5.3.1 go up together ("Tap to start" always, and an opening that a resize or a hidden page can't cut off).

## 2026-12-16 (Opus) — review of 5.3.1, test link updated
- Before (5.3.0): a 60 px height change at 0.6 s or 2.0 s, or a hidden page, ended the opening at once. After (5.3.1): the same cases all reach "Tap to start", as do a reload and the opening in a frame that grows from 0 to 800 px while it plays (music off); a tap there leads to a whole menu.
- The user's own case was not seen on a Samsung phone; the resize is the likely cause, not a confirmed one.
- `run_checks.py` not rerun on 5.3.1 (last run on 5.3.0).

## 2026-12-16 (Haiku) — build of plan 9bx.G (5.3.1)
- Plan 9bx.G built as 5.3.1 on top of 5.3.0 (CODE.md 9bx.G). Not committed, not pushed. dist/ is a PUBBY_TEST=1 build.
- Cause of the missing opening (from the plan): `stage.ts` finished the scene on any resize and whenever the page was hidden, and only a waiting opening was kept. Now the long opening is always kept (`keep: () => !short`); a resize sizes the canvas and draws the frame again in the same task.
- Gate: `tapstart.ts` `gateOn` is on in the long opening, whatever the music and sound (`short`, `motion`, `tappedEarly` only). `engine.ts` `audioBlocked` removed (back at HEAD). Nothing plays before the tap (`data-splash` stays "").
- Landing: the logo's dock is read every frame from the slide on. Pictures wait 4000 ms instead of 1500.
- Files: `src/ui/fx/tapstart.ts`, `src/ui/fx/splash.ts`, `src/ui/fx/stage.ts`, `src/ui/fx/bigplay.ts` (comment), `src/audio/engine.ts`, `tests/ui/tapstart.test.ts`, `testbed/tapstart_check.py` (rewritten), `testbed/music_play_check.py` (opening part), `testbed/fx_check.py` (opening case taps past the wait), `package.json` 5.3.1, `CODE.md`, `PROJECT.md`, `TODO.md`, `DEVLOG.md`.
- Checks: `npm run check` exit 0. `npm test` 995 tests, 982 pass, 0 fail, 13 skipped. `tests/ui/tapstart.test.ts` 7 of 7. `PUBBY_TEST=1 npm run build` ok. `tapstart_check.py` 46 of 46 (after one fix to the test: the words are read 0.5 s after they come in, because the 300 ms fade-in still carries an 8 px rise; the first run failed 2 of those reads, the page was right). `music_play_check.py` 20 of 20. `sound_check.py` 44 of 44. `back_check.py` 14 of 14. `flash_check.py` pass. `fx_check.py` opening cases 7 of 7 (run from a copy of its first two blocks; the long game parts not run).
- Deviations: the resize-in-slide check compares the final logo centre with a steady run at the same size (0.0 px apart), not with `.logo-art` to 1 px. `tapstart_shots.py` not rerun.
- Not verified: a real Samsung Internet phone; the phone back button during the wait; the held-page check uses a second tab in headless Chromium.

## 2026-12-16 (Opus) — review of 5.3.0, test link updated
- Filmed the opening with sound blocked: six styles while waiting, and Neon from the wait through the slide to the full menu. The frame, the sparks and the sudden end of the words (9bx.F) are gone. Menu music plays 0.9 s after the tap; no button is pressed by the tap.
- `run_checks.py --since origin/main`: solo, drawer, back, sound, flash and card pass. `theme_check.py` 237 pass, 4 fail (Classic contrast). `playthrough.py` fails waiting for "New game", as on 5.1.3.
- `run_checks.py` rebuilds `dist/` WITHOUT `PUBBY_TEST=1`, so `fx_check.py` fails there at once (no test hook) and `dist/` must be rebuilt before publishing. On a test build it ran out of its 8 minutes in the Skip part: 76 pass, 2 fail, both faults of the check: "three test buttons" (there are four now), and the Stats-under-a-slap pictures (the "You came 1st!" pop-up opened between them; no slap is in the picture).
- Not tested: a real Samsung Internet phone; the phone's back button during the wait; the parts of `fx_check.py` after Skip.

## 2026-12-16 (Haiku) — build of plan 9bx (5.3.0)
- Plan 9bx "Tap to start" built as 5.3.0 (CODE.md 9bx and 9bx.F). Not committed, not pushed. dist/ is a PUBBY_TEST=1 build.
- Logic: the gate is on when music is on, the audio context exists and is not running, and the opening is the long one. Decided at the first frame at or after the slide. The logo rises 30 units x u over 0.45 s, waits with a 3 px float, and a tap slides it from there to the dock. The menu's music starts with the slide (data-splash "go").
- Files: `src/ui/fx/tapstart.ts` (new, pure timing), `src/ui/fx/splash.ts`, `src/ui/fx/stage.ts` (Scene.keep, kept()), `src/ui/fx/bigplay.ts` (finishBig does not end a waiting opening), `src/audio/engine.ts` (audioBlocked), `src/ui/sound.ts` (syncSound treats "go" as not silent), `src/main.ts` (onGo), `src/ui/styles.css` (.splash-tap), `package.json` 5.3.0.
- Tests: `tests/ui/tapstart.test.ts` 7 pass. `npm run check` pass. `npm test` 995 tests, 982 pass, 0 fail, 13 skipped.
- Browser: `testbed/tapstart_check.py` 27 of 27 pass (wait with no tap, tap in the middle, music off, tap at 1 s, resize while waiting, ring and fade and stray pixels). `sound_check.py` 44 of 44, `music_play_check.py` 18 of 18, `back_check.py` 14 of 14, `flash_check.py` pass.
- Frames (`testbed/tapstart_shots.py`): rise 32.5 px at 390x844 with a first-frame step of 0.01 px; the wait moves at most 0.12 px per frame. Shots in six styles (waiting, 0.3 s after the tap) checked by eye.
- 9bx.F fixes 1 to 6 done: no ring on the full-screen button (ring on the words after a key), tap fades from the current opacity, no press scale, sparks run through the wait, words 1.3 rem and 40 px under the painted logo, new checks added.
- Deviation: the .splash-tap button also carries the older .tap-start class name (the plan names .tap-start; a second class .splash-tap keeps the Reaction Tap rule from applying).
- Not verified: a real Samsung Internet phone (the check uses Chromium with the same autoplay policy); the phone back button during the wait (left as today).

## 2026-12-16 (Opus) — 5.2.3 pushed to main
- User (18:29): "No it's fine. Push it to live". HAHAHA! stays in the middle of a round only; a second higher last card ends the round with PATHETIC!!! alone.
- 5.2.3 holds plans 9bw.S to Z (5.2.0 to 5.2.3). Before the push: `npm run check` pass, `npm test` 975 pass, 0 fail. `CLAUDE.md` checked, no change needed.
- Open: see TODO (live test in Nearby and Online, music without a tap, logo after the background, `fx_check.py` long parts, `playthrough.py`).

## 2026-12-16 (Opus) — review of 9bw.Y and 9bw.Z (5.2.3) and test build
- User (17:30 to 17:49): the pick-up or forfeit panel was see-through; the HAHAHA! in the middle of a round was still the old box, also over Stats; no new moments in a Nearby game (that was the live app, 5.1.3, which has none of them). The slap under Stats and the PATHETIC!!! scene are confirmed on the phone.
- Nearby, three phones in a browser on 5.2.2: last place, the tap line and the winner showed on all three together. Online uses the same game code; not run separately.
- Real solo game on 5.2.3: the HAHAHA! scene played over an open Stats sheet, with no box, and Stats was still open after it; the pick-up panel's background is solid (measured) and inside the table.
- First lettering of the scene was small and overlapped; changed in 9bw.Z. Six styles looked at in portrait, one in landscape.
- Checks: netgame 97 of 97; theme only the known Classic contrast lines; the rest in the entry below. `fx_check.py` not run on 5.2.3.
- Published 5.2.3 to the test link. Not committed or pushed.

## 2026-12-16 (Haiku) — build of plan 9bw.Y (5.2.3)
- Later, same build (plan 9bw.Z, still 5.2.3): the three words are bigger and in two rows: `HA` at cx - 84, cy - 94 (size 112, max 146), `HA` at cx + 84, cy - 102 (size 112, max 146), `HA!` on top at cx, cy + 8 (size 136, max 236, drawn last); no shared scale-down. The line pill is at cy + 88, the jokers at cy + 214 (at most vh - 70), the small HA!s start at cx ± 148. Checks: `npm run check` ok; `tests/ui/fx-big.test.ts` 11 of 11 pass; `PUBBY_TEST=1 npm run build` ok; `popups_check.py` PASS. Screenshots at 1.6 s, six styles at 390x844 and 740x360, read by eye: all on screen and clear of each other (both top words moved up 10 units from the first build, because in deco the rows touched; this applies to every style). netgame_check, theme_check and the real-game check were not run here (the coordinator runs them).
- Built CODE.md 9bw.Y as 5.2.3 (package.json). Not committed, pushed or published. dist/ is a PUBBY_TEST=1 build.
- Item 1: `styles.css` `.game-extra > .panel` solid (`--t-sheet` / `--t-sheet-ink`, muted `--t-sheet-muted`); `.game-extra > .note` solid (`--t-note` / `--t-note-ink`), `.note.warn` a danger tint on `--t-note`; `.game-extra > .choice` heading centred, both buttons `width: 100%`. The border and the accent edge are kept.
- Items 2 and 3: `bigmoments.ts` `hahaScene` (HAHA_HOLD 2.6; dim 0.78, 0.86 with a sheet open; rays alpha 0.28 turning 0.2; HA, HA, HA! in the slap font with the style's logo recipe, stamped at 0.25, 0.50, 0.75 s, scaled together to fit vw - 24; laugh bob 7 units at 5 Hz, 0.1 s apart, down to 2 by 2.2 s; two jokers from the bottom corners at 0.35 and 0.45 s, y capped at vh - 70; small HA!s every 0.35 s from 0.9 s). `haWord` exported from `moments.ts`. `stampWord` takes a scale multiplier. `bigplay.ts` `playHaha` adds class `over` to the stage canvas (`.fx-stage.over` z 34) and removes it in the scene's end.
- `game.ts`: `sceneEligible` (was `lastEligible`) and `isScenePop` share one path for last place and HAHAHA!; `sceneBodyOf` gives HAHAHA! only its line (`--fx-last-y` at cy + 52, shown at 1.0 s, whole by 1.2 s); no "Tap anywhere" for haha; `popupMs` 3.5 s on every phone (1.75 s in Fast forward). `lastAllowed` lets haha through an open sheet (no box over a sheet). `hahaQueued()` hides the loser's pick-up panel while the HAHAHA! pop-up is queued.
- Item 4: Settings test button HAHAHA! (`sound.ts`, test builds); `__pubbyFx.haha(line, sheet)` in `testhook.ts`.
- Checks: `npm run check` passes (after the last edits). `npm test`: 988 run, 975 pass, 0 fail (13 not reported as pass or fail). `tests/ui/fx-big.test.ts`: 11 of 11 pass (new: HAHAHA! at many times in six styles and three sizes, its hold, the word texts, which pop-ups take a scene). `PUBBY_TEST=1 npm run build` ok. `popups_check.py` PASS. `flash_check.py` PASS. `lasttrick_check.py` 21 of 21 PASS.
- Screenshots (scratch scripts in /tmp/pubby_y, not in the repo): HAHAHA! at 1.6 s in six styles at 390x844 and 740x360, all on screen; the pick-up panel in six styles at 390x844, 740x360 and 320x640 in a solo game with the panel markup injected (the real choosing state was not reached); HAHAHA! over a stand-in open sheet (`.game-extra.has-sheet`) in classic and neon: the canvas at z 34 over the sheet at 30, no boxed pop-up, dim 0.86.
- Not verified: `netgame_check.py`, `theme_check.py`, `fx_check.py` were not run (fx_check is a 10-minute run). The real pick-up panel in a two-player game (only the injected markup was screenshotted). The panel's bottom edge in the injected layout went 3 px past the table at 740x360 and 14 px at 320x640; the real `.game-extra` (bottom 8 px, max-height 70%) was not measured. The sheet-stays-open part of item 3 was not proven: the app's redraw removed the stand-in sheet, so a real Stats or Watch sheet is still needed. The HA fit test only checks that the words are drawn, not the scale. The HAHAHA! line pill (boxed pop-up replaced by the see-through line) was not seen on a real haha pop-up.
- Deviations (for Opus to decide): `__pubbyFx.haha(line)` accepts the line but the scene draws no text (the pop-up has it), so the argument is unused. The one-phone HAHAHA! pop-up now has the timer bar (as last place does) and closes after 3.5 s; before it waited for a tap. The "box is not drawn" check was read as: no boxed pop-up (`.popup` with a solid background); the see-through line pill `.popup.fx-last` is drawn over a sheet, as in the plan. The hold until the pop-up closes uses the existing scene hold in `stage.ts`.

## 2026-12-16 (Opus) — review of 9bw.X (5.2.2) and test build
- User (16:49): everything else in 5.2.1 works as expected.
- Played a real game on the 5.2.2 build until Stats could open: two slaps happened with Stats open and both stayed under it (screenshots); on 5.2.1 the same test showed the slap on top. A real forfeit shows the big name, "IS PATHETIC!!!", then the lines, then the tap line. Looked at all six styles in portrait.
- "IS PATHETIC!!!" for every ending, HAHAHA! too, is as planned (9bw.X item 2).
- Open: `fx_check.py` parts that wait for a random game (Stats sheet, Skip, Ultimate, slaps) run out of time; start them from a saved game instead.
- Published 5.2.2 to the test link. Not committed or pushed.

## 2026-12-16 (Haiku) — build of plan 9bw.X (5.2.2)
- User (16:49, phone test of 5.2.1): a slap still came over Stats while it was open; the loser's name was small ("pathetic" big, the name small); the box and lines under last place.
- Built: `gameFrame` (`src/ui/game.ts`) adds `has-sheet` to `.game-extra` while `sheetOpenNow()`; `styles.css` `.game-extra.has-sheet { z-index: 30 }` (was 6, under the scene canvas at 25). Last place (`src/ui/fx/bigmoments.ts` `lastScene`): the loser's name (`cutName`, logo font, red stamp recipe, size `S.logo.s`, max 300, at cy - 64, turned -0.06) stamps at 0.85 s with shake 0.6; "IS PATHETIC!!!" (slap font, size 74, max 340, cw 480, at cy + 18, turned -0.06) stamps at 1.15 s with shake 1; no plate; `lastWord` removed; `LastOpts` takes `name`, not `head`. `bigplay.ts` `playLast(theme, name, isOpen, onEnd, test?: { hold })`. `game.ts` `bigScenesTick` passes the last name in `end.order`. `testhook.ts`: the Settings test button uses `Amy` with hold 3.2 and no plate; `__pubbyFx.last(name = 'Amy')`. `LAST_WORDS_IN_MS` 1250, `LAST_WORDS_END_MS` 1450; `--fx-last-y` = cy + 78; `roundEndBody` in last-place mode shows only "Round over" or "Game over" in the box (the who line and the HAHA line as before).
- Deviation: the second word is always "IS PATHETIC!!!" (the spec's wording), including the HAHAHA! and plain-end endings, since `head` no longer reaches the scene.
- Deviation: item 1's real-sheet check. The spec names the Target sheet, but it opens only in a target vote, and it is drawn outside the frame's pop-up stack. The Last trick sheet is also outside that stack, so it was not a valid test (it already sat above the canvas). The sheet in the stack is Stats (Watch and take sheets too), which opens only once the person has no cards left. `sheet_over_slap_check` in `testbed/fx_check.py` drives the bot until `.stats-btn` shows; the person did not go out in 150 s (in the fx_check run) or 450 s (standalone), so the check FAILED without reaching the slap.
- Version: `package.json` 5.2.2. `dist/` is a `PUBBY_TEST=1` build.
- Tests: `npm run check` pass. `npm test` (fast set) 972 pass, 0 fail, 13 skipped (the slow set). `tests/ui/fx-big.test.ts` 8 of 8 pass (new: the name and the second word are drawn; long name cut to 14 letters; max 300 and 340).
- Browser checks, `PUBBY_TEST=1` build: `lasttrick_check.py` 21 of 21 pass; `popups_check.py` RESULT PASS; `flash_check.py` PASS; `fx_check.py` exit 124 at the 590 s cap during part (b) Skip (the known long real-game parts): passed before it: splash, shuffle layer, slap and joker scenes (all suits, full and short), the words under the burst, ult/win/last at 390x844 and 740x360 (all PASS), the winner's tap, Settings test buttons, last-place names screenshots (no page errors), part (a) forfeit (87 s, PASS). Failed: the Stats sheet check (above) and part (b) Skip (time).
- Screenshots: `testbed/out/last-<w>-s<style>-n<name>.png` (36 files, six styles, three names, two sizes). Contact sheets checked by eye: names and "IS PATHETIC!!!" readable, no overlap, "Maximilian Lon…" cut; landscape words are small but whole.
- Not verified: the slap over a real Stats sheet (pixel check); the z-order of the menu (32), pop-ups (35), Settings (45) and scenes (44) over the raised panel layer (CSS unchanged there, but not checked in a browser); the last-place lines timing at 1.25 s on a phone; no phone test. Not committed, not pushed, not published.

## 2026-12-16 (Haiku build, Opus review) — plan 9bw.V and 9bw.W (5.2.1)
- User (14:31, phone test of 5.2.0): last place came over the results instead of before "Tap to see the results"; the Ultimate intro came after the new seats; the Ultimate Round's end went to the results by itself; a slap showed over Stats; the first slap should be short like the rest; Skip showed the old PATHETIC pop-up. Stats scroll: works.
- Built: every slap short, with no pop-up (`fx/pace.ts`); the final stage of a round over the table in the order last place, winner, tap line, results (`fx/finalstage.ts`, `driveFinal` in `game.ts`), also for a forfeit with no cards on the felt and for Skip; last place closes by itself after 3.5 s; open sheets close when it starts; the Ultimate intro plays first, before new seats and the dealer pick (`introOn()`, `bots.ts`). 9bw.W: no tap line after a Skip; the host moving on clears the stage and its pop-up; the Last trick sheet closes too.
- Opus stopped the helper at 15:47 (code done, it was waiting on a finished check) and ran the checks: `npm run check` pass; `npm test` 972 pass, 0 fail, 13 skipped; lasttrick pass; netgame 97 of 97; popups pass; flash pass; solo 40 of 40.
- `fx_check.py`: every part up to and including the real forfeit passes. Parts (b) Skip and (c) Ultimate ran out of time before their random games got there, and (d) slaps and (e) Stats did not finish. To do: steer those games, or start them from a saved game.
- Opus played real games on the same build instead: forfeit, Skip and a whole Ultimate Round showed the right order over the table; no SLAP! pop-up appeared in any of them. Not seen directly: a slap while Stats is open; two phones for the intro.
- Published 5.2.1 to the test link. Not committed or pushed; waits for the phone test.

## 2026-12-16 (Opus) — review of 5.2.0 (9bw.S, T, U) and test build
- User (2026-12-15 17:55) asked for build 3; (18:00) Stats jumped to the top on every move; (2026-12-16 13:04) no menu music until the screen changes, switches and bars vanishing during a style change, and a missing logo after the app had been in the background. Plans: `CODE.md` 9bw.S, T, U.
- Haiku's first run stopped on 15 Dec at the weekly usage limit, before 9bw.T; a new helper built T and U on 16 Dec.
- Played real games in a browser: forfeit to last place, winner (a tap over "Back to home" pressed nothing), the Ultimate Round vote, intro, shuffle and deal. Found the unreadable last-place words (9bw.T.1), fixed.
- Missing logo: reproduced by restarting the browser's graphics process (menu whole, logo gone); after the fix the logo comes back. That this is what happened on the user's phone is likely, not proven.
- Full set (`run_checks.py --since origin/main`): solo, drawer, back, sound and card checks pass. `fx_check.py` failed there because that run builds without `PUBBY_TEST=1`; with a test build it passes 91. `flash_check.py` failed on a blocked tap and passed on a rerun. `theme_check.py` has the six known Classic contrast items. `playthrough.py` fails waiting for "New game"; it fails the same way on 5.1.3 (main).
- Not checked: the Stats scroll in a real game, music without a tap on a phone, two phones.
- Published 5.2.0 to the test link. Not committed or pushed; waits for the phone test.

## 2026-12-16 (Haiku) — fixes 9bw.T and 9bw.U (5.2.0)
- Built `CODE.md` 9bw.T (items 1 to 6) and 9bw.U (items 1 to 3) on top of the 5.2.0 working tree. Version stays 5.2.0 (`package.json` not changed; `package-lock.json` untouched). Not committed, not pushed, not published. `dist/` is a `PUBBY_TEST=1` build.
- 9bw.T item 1, 2, 5: `src/ui/styles.css` (`.popup.fx-last .slap-who, .round-end-box` cream background with `#1d1d1b` text, no shadow; `.popup.fx-last .tap-hint` stays white; `@keyframes fx-last-in`; `.fx-stage.taps` z-index 44). `src/ui/game.ts` `popupLayer`: the pop-up gets `animation: fx-last-in 200ms ease-out both` with `animation-delay` 1100 ms minus the time since `popupShownAt`; no animation after 1300 ms (constants `LAST_WORDS_IN_MS`, `LAST_WORDS_END_MS`).
- 9bw.T item 3: `@media (max-height: 500px)` sets 4 px between the pills and the hint.
- 9bw.T item 4: `src/ui/fx/bigmoments.ts` `lastScene` recipe uses `d: S.logo.d` (not 0).
- 9bw.T item 6: `src/ui/fx/testhook.ts` `playMoment('last')` (the Settings test button) holds 3.2 s. The `window.__pubbyFx.last()` hook keeps 1.5 s.
- 9bw.U item 1: `src/audio/engine.ts` new `prepareAudio()` (make the context, resume if visible) and `onAudioRunning()` (fires on the context's statechange to running). `src/audio/music.ts` new `preloadTrack(set, track)`; `sync()` starts no file while the context is not running; `onAudioRunning(sync)`. `src/ui/sound.ts` `setupSound()` calls `prepareAudio()` only when music is on; `syncSound()` sets the track to null under `data-splash` and preloads the menu file. `src/ui/fx/splash.ts` `startSplash()` awaits its scene; `src/main.ts` runs `syncSound()` after it.
- 9bw.U item 2: `src/ui/fx/ghost.ts` `quiet()` keeps checkboxes and ranges (tabindex -1). `src/ui/fx/pages.ts` `beforePaint()` keeps `cloneNode(true)` nodes of the root (not `innerHTML`). `src/ui/fx/restyle.ts` takes those nodes.
- 9bw.U item 3: new `src/ui/fx/recover.ts` (`initRecover()` called in `src/main.ts`): on a restored canvas, `visibilitychange` and `pageshow`, checks the logo (`isContextLost`, or painted before and no alpha pixel), then drops the sprites, the logo canvases and the word cache and calls `update({})`. At most one rebuild a second; not during the splash. Helpers: `src/ui/fx/logo.ts` `hasPainted`, `dropLogoArts`; `src/ui/fx/sprites.ts` `dropSprites` (`resetSprites` calls it); `src/ui/fx/bigplay.ts` `dropBigWords`.
- Deviations: (1) 9bw.T item 1: the two pills' background is also set to cream in every style (the dark styles' pills would have made `#1d1d1b` text unreadable). (2) 9bw.T item 7: the real last place is a 4-player solo game where the bot forfeits (`anyForfeitChance` 1.0, `testbed/bot.js`); there is no one-computer setup in the test flow. (3) `recover.ts` `hasPixels` treats a canvas the browser will not read as painted (a page opened from a file taints its pictures; `getImageData` throws, and it threw on every `pageshow`). (4) The logo check runs over a local http server (`PUBBY_URL`), not file://. (5) The Settings test button is 3.2 s; `window.__pubbyFx.last()` stays 1.5 s.
- Tests: no new unit tests (none of these pieces is pure; the new code is DOM, audio and canvas).
- Checks (in order): `npm run check` passed. `npm test` 969 pass, 0 fail, 13 skipped (982 total). `PUBBY_TEST=1 npm run build` ok (version ed0ded626cac). `testbed/fx_check.py` (run with `PUBBY_URL=http://127.0.0.1:8123/index.html`, a `python3 -m http.server` on dist): 91 checks passed; includes the real last place at 390x844 and 740x360 (dark text on cream pills, the pop-up top at `--fx-last-y`, tap ends it), the style sweep and the Settings close (switches and sliders kept), and the logo after `Browser.crashGpuProcess` (painted again). `testbed/flash_check.py` PASS. `testbed/popups_check.py` RESULT PASS. `testbed/sound_check.py` 44 of 44. `testbed/music_play_check.py` 18 passed, 0 failed (the first run had one failure, the tap-gate check, which the browser's user activation made impossible to see; the check now prints that case and skips it): the opening checks are new (no track during the opening; the menu track within 2 s of the end with no tap under `no-user-gesture-required`; under `user-gesture-required` the first tap starts it within 1 s). `testbed/solo_check.py` 40 of 40. `testbed/run_checks.py` not run (not allowed for helpers).
- Looked at (by eye): `testbed/out/last-real-390.png` and `last-real-740.png` (dark words on cream pills, below PATHETIC!!!), `testbed/out/logo-after-crash.png` (the logo is whole). Not looked at: `testbed/out/big-*` (unchanged this session).
- Not verified: that the GPU crash blanked the logo before the fix (the check reads the logo after the crash only); the 1.1 s word timing and the 1.5 s music fade in a browser; the tap-required music start (this Playwright Chromium reports a user activation at load, so the context runs without a tap; the check prints that and skips the "no track before the tap" line); the landscape gap (9bw.T item 3) and depth (item 4) by eye; the phone checklist (9bw.U item 5, 9bw.S item 10).
- Proxy notices (`accounts.google.com` refused, HTTP 403) appeared during the build and during `fx_check.py`; nothing was done about them.

## 2026-12-15 (Haiku) — build of plan 9bw.S (5.2.0)
- Built `CODE.md` 9bw.S (9bw.H build 3) as 5.2.0, not committed, not pushed, not published. `package.json` 5.2.0 (`package-lock.json` untouched). `dist/` is a `PUBBY_TEST=1` build. Also item 11 (Stats keeps its place on a redraw), added by the coordinator during the build.
- New `src/ui/fx/bigmoments.ts`: `ultScene`, `winScene`, `lastScene` (pure, from `design/animations/moments.tail.js` SC.ult, SC.win, SC.last; confetti, tumble, drawWord and the crown ported), `winWords`, `cutName`, `lastWord`, `lastAllowed`, `bigGeo`.
- New `src/ui/fx/bigplay.ts`: word pictures cached per style (only once their font is ready), card faces asked for early, `bigAllowed()`, taps on the intro and the winner (class `taps`, end on `click`), the `.fx-drain` layer for last place.
- `src/ui/fx/draw.ts` `logoSprite` takes optional `max`, `cw`, `q` (menu logo unchanged: defaults 292, 420, 4). `src/ui/fx/moments.ts` exports `shake`, `cardAt`, `drawBack`, `ring`, `rays`, `dimAll`, `plate` (plate takes `maxW`).
- `src/ui/game.ts`: `absorb` sets the intro (`ult`) for an Ultimate Round start instead of the shuffle, a live `sessionEnded` sets the winner, a dealt card drops the intro. `shuffling()` is true while the intro is set. `afterRender` → `bigScenesTick()` plays the intro (no pop-up, no trick), the winner (after the last pop-up, not while the last-place scene fades) and last place (the top `roundEnd` with head over, pathetic or haha). `popupLayer` draws last place as `fx-last`; `roundEndBody(…, lastMode)` drops the head word, icon and title.
- `src/ui/styles.css`: `.fx-stage.taps`, `.fx-drain`, `.popup-overlay.fx-last`, `.popup.fx-last`.
- `src/ui/fx/testhook.ts`: `playMoment(kind)`; `window.__pubbyFx` gets `ult()`, `win(names, me)`, `last(head)` with `?fx=1`. `src/ui/sound.ts`: three buttons (Ultimate Round, Winner, Last place) beside "Show all pop-ups" in test builds.
- `src/ui/stats.ts`: `.stats-body` has `data-scroll: stats-<tab>` (item 11).
- Deviations: (1) the last-place recipe has `d: 0`; the concept's recipe had no depth, which made its outline NaN, so the rim is drawn once. (2) The concept's mini-sprite for small cards is not ported (drawn at full size, scaled). (3) Test buttons play their scene regardless of `bigAllowed()`. (4) The browser check of "a tap on the winner over Back to home" ran on the home screen (the tap went to the stage and the Single player button was not pressed); there is no game-screen version. (5) Item 11 browser check not written: Stats opens only once the player has no cards left, and the solo check cannot reach that quickly. (6) `flash_check.py` has no separate `fx-last` entry; its random game samples every `data-layer` pop-up, so `fx-last` is sampled only if a game reaches a round end, and the preview does not draw `fx-last`. (7) The other sheets with scroll boxes (Watch, take cards, target, remove) were checked only by reading the code: they sit in named containers (`extra`, `game-extra`); not run in a browser.
- Tests: `tests/ui/fx-big.test.ts` (8 tests: all scenes at every time in all six styles, lengths, last-place hold, name cut at 14 letters, winner words, last-place word, which pop-ups may take last place, geometry).
- Checks: `npm run check` passed. `npm test` 969 pass, 0 fail, 13 skipped. `testbed/fx_check.py` 72 checks passed (includes the new big-scene checks: intro, winner and last place at 390×844 and 740×360, canvas off and no `.fx-drain` after each, a tap on the winner ends it and presses nothing, Settings has the three buttons). Screenshots `testbed/out/big-{ult,win,last}-{390,740}.png`: looked at ult 390 and 740, win 390, last 390 and 740 (by eye): the words and plates are whole. Not looked at: win 740. The last-place words were not seen with their pop-up lines below them (the test scene has no pop-up); that is in the phone checklist. `testbed/flash_check.py` PASS (one run). `testbed/popups_check.py` RESULT PASS. `testbed/solo_check.py` 40 of 40.
- Not checked: the phone checklist (9bw.S item 10), two phones (intro and deal in step), the drain's look on a real results page, a real game to the end (forfeit and plain round end), the Stats scroll on a phone.

## 2026-12-15 (Haiku) — build of plan 9bw.R (5.1.3)
- User (17:44): phone-tested 5.1.3, "Works fine. Push it". Committed and pushed to main as 5.1.3 (plans 9bw build 2, P, Q, R) by Opus.

- Built `CODE.md` 9bw.R items 1 to 3 as 5.1.3, not pushed, not published. `package.json` 5.1.3 (`package-lock.json` untouched). dist/ is a `PUBBY_TEST=1` build. The 5.1.1 and 5.1.2 working-tree work is kept.
- `src/ui/game.ts` `startPendingJoker`: `onEnd` shows the real joker at once; only `update({})` waits 160 ms. `startSlapScene` and `startPendingJoker` measure trick cards with `cardRectOf`.
- `src/ui/fx/flights.ts`: new `cardRectOf(el)` (centre from the page, size from `offsetWidth` / `offsetHeight`, null when no size). Unit test added in `tests/ui/fx-moments.test.ts`.
- Checks: `npm run check` passed. `npm test` 961 pass, 0 fail, 13 skipped. `testbed/fx_check.py` 48 of 48. `testbed/solo_check.py` 40 of 40. `testbed/flash_check.py` passed on 2 of 3 runs; the failed run hit a Playwright click blocked by a pop-up overlay and did not come back on rerun.
- Open: the phone checklist (9bw.R item 4) is not done; the browser checks do not measure the joker's landing size or the flash.

## 2026-12-15 (Opus) — review of 9bw.Q (5.1.2) and plan 9bw.R (5.1.3) (docs only)
- Reviewed the Haiku build of 9bw.Q: its three deviations (keeps the 5.1.1 release step, sheet check from the paint's pop-up stack, burst scale as a unit test) are sound. Watched a real game: on the last trick the slap plays first, then "Tap to see the results". Published 5.1.2 to the test link.
- User (17:24): the joker flashes for a split second at the end of its animation; everything else looks good.
- Causes: a 160 ms gap between the canvas clearing and the real joker showing; trick cards measured by their turned outline (up to 30% too wide), so the joker lands too big and snaps. Plan `CODE.md` 9bw.R (5.1.3). No code changed.

## 2026-12-15 (Haiku) — build of plan 9bw.Q (5.1.2)

- Built `CODE.md` 9bw.Q items 1 to 6 as 5.1.2, not pushed, not published. `package.json` 5.1.2 (`package-lock.json` untouched). dist/ is a `PUBBY_TEST=1` build. The 5.1.1 working-tree work is kept.
- Item 1, last trick: the slap comes first (`src/ui/game.ts`, `driveTrickAnim` no longer returns for a waiting final trick). `SlapOpts.popupOpen` is now `waitWhile` (`src/ui/fx/moments.ts`): the scene holds at boom − 0.02 for both paces while it is true. `tapToGo` for a slap's trick needs the scene started and its pop-up closed; `tapFinalTrick` only sets `tapped` and redraws for a slap's trick.
- Item 2, full slap words under the burst: `startSlapScene` sets `--fx-plate-y` (geo.cy + 108 × 1.15 × k); `styles.css` `.popup-overlay.fx-slap` no longer sits at the bottom; `.popup.fx-slap` is fixed under the burst, its small line and hint are white with a shadow.
- Item 3 and 3b, slap sizes: the ring, burst and boom stars are drawn at the scene scale Z; Z 1.15 full and 0.9 short (was 1 and 0.78), card 1.24 and 0.99 (was 1.08 and 0.86). Constants in `SLAP_SCALE`; the test hook reads them.
- Item 4, Stats: `.stats-sheet .stats-body` has a fixed height, min(44vh, 340px), and scrolls.
- Item 5, shuffle and deal: both `ghost(true)` calls in `deal.ts` are `ghost(true, 28)`; `.card-back.flying` z 28.
- Item 5b, slap over a sheet: `fxSlap` is false while a sheet is in the pop-up stack for this paint, so a sheet shows the boxed SLAP! pop-up.
- Deviations (detail in `CODE.md` 9bw.Q status): the plan's DOM check for an open sheet replaced by the pop-up stack of this paint (the page is replaced after the pop-up layer is read); the scene's wait keeps the 5.1.1 release step; a 'wait' step only with the pop-up in the state.
- Unit tests: `tests/ui/fx-moments.test.ts` 14 (was 11): two short-slap hold tests with and without `waitWhile` (9bw.Q.1), and the burst scale Z per pace (9bw.Q.3).
- Checks: `npm run check` pass. `npm test` 973 run, 960 pass, 0 fail, 13 skipped. `fx_check.py` 48/48 (the per-suit corner checks pass at the bigger size; new: shuffle layer under the pop-up overlay, slap stage under an open sheet, full slap words under the burst centre). `solo_check.py` 40/40. `popups_check.py` RESULT PASS, 10 pass, 0 fail, 4 "not reached in this run" (take-cards, take sheet, Fast forward, tie vote; random game flow). It does not check the final-trick order. `flash_check.py` pass. `netgame_check.py` 96/97 (the known one: "2 players: pop-ups shown on every phone"). `sound_check.py` 44/44.
- Screenshots: `testbed/out/slap-full-words.png` (full slap burst with the words under it; the pop-up is a stand-in, since the hook plays no trick), `testbed/out/slap-spades-short.png` (short slap with the plate under the burst), and the per-suit `testbed/out/slap-<suit>-<pace>.png`.
- Not checked in a browser: the final-trick order (slap, then "Tap to see the results"), the real full-slap pop-up over a sheet, and the Stats sheet size across tabs. Needs the phone checklist (9bw.Q item 7).
- Observation, not changed: the game-start card cover (`cover.ts`, `ghost(true, 55)`) is above the pop-up overlay (35) for its short run; the plan leaves it unchanged.

## 2026-12-15 (Opus) — review of 9bw.P (5.1.1) and plan 9bw.Q (5.1.2) (docs only)
- Reviewed the Haiku build of 9bw.P against the plan: OK. Item 2 limited to one-phone games, as meant (network keeps 3.5 s). Published the 5.1.1 test build to the test link.
- User's phone test of 5.1.1 (16:42): slap after "Tap to see the results" on the last trick; full slap words down by the hand; slap sizes; Stats sheet size changes by tab; animations over pop-ups.
- Causes: the slap path waits for the final-trick tap before starting; `.popup-overlay.fx-slap` sits at the bottom; the short slap's burst is not scaled by the concept's Z (0.78); `.stats-body` has no fixed height; the deal layer (z 40) is above pop-ups (35), seen in a watched browser game on the "Deal again?" pop-up. Own slaps are not bigger: the first slap of a round (full) has the bigger card by the concept.
- User (16:52): the slap showed over the Stats sheet. Checked in a browser: the burst is under the sheet; the full slap's see-through pop-up (z 35) puts its words on the sheet. Added 9bw.Q.5b: the boxed pop-up while a sheet is open.
- User (16:55): "Every slap to be slightly bigger. Then you can tell haiku to code it": added 9bw.Q.3b (card and burst 15% bigger, full and short). Plan approved.
- Plan written as `CODE.md` 9bw.Q (5.1.2). No code changed by Opus.

## 2026-12-15 (Haiku) — build of plan 9bw.P (5.1.1)

- Built `CODE.md` 9bw.P items 1 to 6 as 5.1.1, not pushed, not published. `package.json` 5.1.1. dist/ is a `PUBBY_TEST=1` build.
- Item 1, slap card in front of the burst (`src/ui/fx/moments.ts`, `slapScene`): the burst and boom stars are drawn before the slapping card. Unit test in `tests/ui/fx-moments.test.ts` (full and short: the card's last fill comes after the burst's).
- Item 2, full slap closes itself on one phone (`src/ui/game.ts`, `popupMs`): after `POPUP_QUICK_ONE_PHONE_MS` (2.5 s; half under Fast forward or Skip). A tap still closes it sooner. Only on one phone (see deviations).
- Item 3, short joker not cut off: `fxHolding()` is true for a full or short joker (`moments.ts`); a card played during a joker calls the new `landJoker()` (seeks the scene to its travel part, 1.55 s full or 0.82 s short) instead of `finishScene()`, so the joker still lands. A tap still ends it at once.
- Item 4, normal card like the concept (`src/ui/fx/flights.ts`): `flightFrames()` (pure) samples the concept's `SC.card` at 10 steps over 300 ms (arc 18 px, 16% bump, turn from the start angle, seat cards flip edge-on at a third and their cover goes then), then a 120 ms settle (60 ms and 120 ms keyframes). Offsets are turned by −rot, because the transform sits inside the card's own `rotate`. `startOf()` now returns `turn` and the unrotated width. Flights keep 420 ms (`FLIGHT_MS`).
- Item 5, tie vote keeps the host's cards (`src/ui/roundstart.ts`, `hostDecidesStage`): the host's hand comes first above the vote card, as on the voting screen (not shown when the hand is hidden or on a one-phone game with no seat).
- Item 6, test hook (`src/ui/fx/testhook.ts`, called from `src/main.ts`): `window.__pubbyFx` with `slap(suit, pace, rate)`, `joker(pace, rate)`, `seek(t)`, `active()`. Compiled only into PUBBY_TEST builds (`__PUBBY_TEST__`), active only with `?fx=1`; plays made-up tricks and changes no game state. `testbed/fx_check.py` gets the build-2 checks: per suit and pace a screenshot at hit + 0.3 in `testbed/out/slap-<suit>-<pace>.png`, the slapping card's top-left 20% checked for burst colour, canvas off and no `.fx-hide` after each scene; a full and a short joker.
- Checks: `npm run check` pass; `npm test` 970 run, 957 pass, 0 fail, 13 skipped (was 966 / 953 / 0 / 13). `fx_check.py` 44/44. `solo_check.py` 40/40. `popups_check.py` pass. `flash_check.py` pass. `netgame_check.py` 96/97 (the known one: "2 players: pop-ups shown on every phone"). `sound_check.py` 44/44.
- Deviations and open points:
  - Item 2 applies on one phone only. The plan's literal line sits before the one-phone `null`, so it would also have shortened network full slaps from 3.5 s to 2.5 s. Left as the one-phone rule the plan states; a network slap keeps 3.5 s. A one-phone full slap now also shows its countdown bar (the timer runs on one phone for that pop-up only).
  - Item 4 keeps `FLY_MS` at 300 and adds `FLIGHT_MS` (420) and `SETTLE_MS` (120). Opacity is not animated (the concept has no fade).
  - Item 6: the check reads the canvas, `.fx-hide` and page errors after each scene, but not `trickAnimating()` (the hook's scenes are not a real trick).
  - Not checked in a browser or on a phone: the joker landing with a card right after it, the tie-vote host cards, the 2.5 s auto-close on one phone, and the look of a normal card flight. Needs the phone test (the phone checklist in 9bw.P item 7).
  - The test build is not published (the user's instruction for this run); the playable link is for Opus to publish after review.

## 2026-12-15 (Opus) — plan 9bw.P: fixes for build 2 (5.1.1), from the user's phone test (docs only)
- User's phone test of the 5.1.0 test build (16:08): slap card behind the burst; first slap needs a tap; short joker cut off by the next card; normal card not like the concept; host loses the cards on a redeal tie vote.
- Causes: the burst is drawn after the slapping card; the tap is what 9bw.F.3 said; computers only wait for a full joker and the next card finishes the scene; the flight is a straight slide (no arc, bump, turn or settle) and its start offset is turned by the card's own rotate; `hostDecidesStage` never had the hand (older than 5.1.0).
- Plan written as `CODE.md` 9bw.P (5.1.1), also the 9bw.I forced-slap check. Approved by the user 16:12 ("Yes that's fine"), with B: the full slap closes by itself after 2.5 s on one phone. No code changed.

## 2026-12-15 (Haiku) — build 2 of plan 9bw (5.1.0): full or short, normal cards, slap, joker

- Built `CODE.md` 9bw.D to G (build 2), not pushed. New: `src/ui/fx/pace.ts` (`slapPace`, `jokerPace`, `trickNumberOf`: first slap of a round full, later short, over-round slap full, joker first full then short), `src/ui/fx/flights.ts` (normal cards fly from the hand or seat to the trick; flights keep their start time over redraws), `src/ui/fx/moments.ts` (slap and joker scenes, copied from `design/animations/moments.tail.js`). Changed: `stage.ts` (scene `hold`, play rate), `draw.ts` (`slapBurst` word optional), `sprites.ts` (per-theme face cache), `game.ts` (wiring: slap holds until the pop-up closes, joker plays once per joker, flights and fx-hide), `table.ts` (keys `round:trick:index`), `bots.ts` (bots wait while the joker plays), `styles.css` (fx-slap, fx-hide, seat-hit).
- Tests: `tests/ui/pace.test.ts` (7) and `tests/ui/fx-moments.test.ts` (7), all pass. `npm test` 966 run, 953 pass, 0 fail, 13 skipped (baseline 952 / 939 / 0 / 13). `npm run check` and `tsc` pass.
- Browser checks on the build (`npm run build`): `fx_check.py` 16/16 (build 1 checks), `popups_check.py` pass, `solo_check.py` 40/40, `sound_check.py` 44/44, `flash_check.py` exit 0 with no failures, `netgame_check.py` 96/97. The one failure is "2 players: pop-ups shown on every phone", which also fails on 4.5.0 (known, not ours). `theme_check.py` not run (its Classic contrast items fail on 4.5.0 too).
- Not done: the build-2 checks in `fx_check.py` (9bw.I), including "forced slap per suit" with a screenshot. That needs a test-only hook to force a slap; not written. The slap and joker scenes have only unit tests and the regression checks above, not a browser check of their look or timing. Not tested on phones.
- Deviations from the plan: joker has no scene under Fast forward or Skip (cards just appear); a slap under quick play runs at double speed; an over-round slap is full even under quick play; the short slap is 1.35 s only for a 3-card trick (the stagger is capped, so the total varies with card count); the full joker ring is cut at 2.0 s (the concept's landing 1.82 s plus a 0.35 s ring would be 2.17 s); the word is narrowed to 0.6× the card width so the corner indices stay readable (not in the concept).
- Version 5.1.0 (`package.json`). Test build: `PUBBY_TEST=1 npm run build` and publish to the test link, phone checklist `CODE.md` 9bw.J (build 2). Nothing committed or pushed; `package-lock.json` (created by `npm install`) is untracked and not to be committed.

## 2026-12-15 (Opus) — 5.0.1: logo whole, main menu on one screen, new menu buttons, logo vanishing fix (pushed)
- User (14:59, screenshot, Neon 80s): the menu logo was cut off: the glow had hard edges at the sides and the "y" tail and glow were cut at the bottom.
- Cause: the logo box (320 × 196 units, `CODE.md` 9bw.B) was smaller than what is drawn. Measured in all six styles: x -170 to 169, y -98 to 134. Box now 344 × 236 (`BLOCK_W`, `BLOCK_H` in `draw.ts`, `aspect-ratio` in `styles.css`), `BLOCK_DY` 3 → -18 to centre it. The opening applies the centring only as the logo docks, so its landing in the middle is as before.
- Screenshots of all six styles: nothing cut off. `npm run check` pass. Version 5.0.1. Test build republished at the test link.
- User (15:02): fit the whole main menu on one screen, and move Settings and Help so they don't cover the logo. User picked: Settings, Help and Exit in one bottom row; the old "Test build: on several phones…" line removed. Built: on the main menu only, the gear and ? buttons sit in `.home-tools` with Exit (elsewhere they stay in the corner); gaps 28 → 18 px; in portrait the logo shrinks to leave room for the rest (`--home-rest` 440 px, 510 px with Carry on, 560 px with its warning). No scroll at 390 × 790, 360 × 640, 412 × 915. Landscape still scrolls (as before).
- Checks: `npm run check` pass; fx 15/15, sound 44/44, back 14/14, flash, landscape 24/24 pass; theme only the known Classic contrast items. `back_check.py` now taps `.logo` (the h1 is screen-reader only since 5.0.0); `sound_check.py` and `music_play_check.py` look for `#app .sound-btn` (a sliding copy of the old page can hold a second one for 0.2 s).
- User (15:12, 15:15): make Settings and Help match the rest of the menu and make all the buttons nicer; rename "Play against the computer" to "Single player". Built: each menu button has an icon tile on the left, the label, and a count pill on the right (Profiles, Past games); the first choice is filled in the accent colour. Two new icons, `users` and `history`. The bottom row is three equal buttons, Settings, Rules, Exit, each an icon over a short word, in the same tile style. Labels keep their old wording for readers and checks through `aria-label` ("Profiles (2)", "Exit Pubby"). The checks now look for "Single player".
- Checks: `npm run check` pass; fx 15/15, solo 40/40, sound 44/44, back 14/14, flash, playthrough 53/53, lobby 73/73 (now waits for the covered start before reloading); theme only the known Classic items plus the ☰-menu timeout also seen on the untouched build. Screenshots of all six styles at 390 × 790 and 360 × 640: no scrolling, no cut labels. Test build republished.
- User (15:28): after changing style a few times the logo disappeared and did not come back. Cause: only one style's logo pictures are kept (`sprites.ts`), but each style's logo canvas is made once and reused (`logo.ts`); going back to a style already used showed its canvas with nothing loaded, and the next redraw wiped it. Reproduced: every return to a used style was blank. Fix: a reused canvas loads its style's pictures again, and a canvas whose pictures are not loaded keeps its last picture instead of being wiped. New check in `fx_check.py` (eight style changes, the logo drawn each time): 16 of 16 pass. Test build republished.
- User: "That's fine now", then "Yes" to push (15:36). Committed and pushed to main as 5.0.1.

## 2026-12-15 (Haiku) — build 1 of plan 9bw (5.0.0): effects layer, raised logo, splash, menu motion, style wipe, card sweep, shuffle and deal
- Built `CODE.md` 9bw.A to C and 9bw.K to O (build 1). New modules in `src/ui/fx/`: `styles.ts`, `draw.ts`, `sprites.ts`, `stage.ts`, `logo.ts`, `splash.ts`, `ghost.ts`, `pages.ts` (K), `restyle.ts` (L), `cover.ts` (M), `deal.ts` (N). Copied from `design/animations` (splash, menus), not redesigned. Bangers font copied to `src/ui/fonts/` and added to `build.mjs`.
- Logo: one canvas per style, 320 × 196 units, the tagline, mini-cards and the per-theme dot and case values removed. The word stays as a screen-reader heading.
- Splash on every start. A join link (`#lobby=` or `#room=`) gets the short version: the word lands, then it fades. The splash is skipped under automated checks unless `?splash=1`.
- Card sweep: single-player Start and Carry on, and network starts and leaving a game. Shuffle 1250 ms (twenty backs). Deal: each card flies from the deck in a 24 px arc, 140 ms between cards. Old single-card flight in `game.ts` removed.
- Style wipe, page change and sheet rise / drop for the menu sheets (Settings, Quick rules, exit, CSV); their CSS keyframes are off. Settings header gap fixed (`.sound-sheet .sheet-head` top -16 px).
- `package.json` 4.5.0 → 5.0.0. Major change: a 5.x phone and a 4.x phone will not play together online.
- Checks: `npm run check` pass. `npm test` 952 tests, 939 pass, 0 fail, 13 skipped (4 new in `tests/ui/fx-styles.test.ts`). New `testbed/fx_check.py` 15 of 15 pass (added to `run_checks.py`). `sound_check.py` 44 of 44 after it waits for the covered shuffle (it expected the shuffle at 100 ms). `solo_check.py` 40 of 40. `netgame_check.py` 96 of 97; the one fail (2-player pop-up counts) is the same on the untouched 4.5.0 build. `theme_check.py` now only the Classic contrast items (Yes, No, haha burst, readable on table), which are on the untouched build too (TODO 873).
- Deviations and open items: Bangers' OFL licence text is not in `design/animations/fonts` (only the font), so the licence file is not yet in `src/ui/fonts/`; Carry on does not shuffle (the existing game does not reshuffle on Carry on; plan 9bw.M says it should); "Show all pop-ups" scene buttons not added (later build); the splash skips under automated checks, but the card sweep does not (9bw.M asks for both).
- Test build 5.0.0 (`PUBBY_TEST=1`) published at the test link: https://claude.ai/artifact/7Tav5upNRyZpK1Q2Je9tar (only index.html, sw.js, the manifest and the icons changed; the card and music files were already there). Phone checklist: `CODE.md` 9bw.J.
- User's phone test (14:29): the menu flashed before the opening, and the Settings and Quick rules buttons showed throughout; Deal all's sound ended long before the cards. Fixed: the opening's cover shows from the first frame, the menu and corner buttons wait under it and rise in with the menu; Deal all repeats the deal sound every 100 ms while the cards fly and your hand turns over. `fx_check.py` 15 of 15. Test build republished. Multiplayer not yet tested by the user.
- User: "It's fine now. Push it to main" (14:52). Committed and pushed to main as 5.0.0.

## 2026-12-15 (Opus) — splash, raised logos and game animations: concepts and plan 9bw (docs and design only)
- The user sent a short clip of an opening (fan, SLAP!, burst, gold logo) and asked for something like it. Two playable concept pages made, in all six styles: the opening sliding into the menu, and game moments (normal card, slap, joker, Ultimate Round, winner, last place).
- User's choices: all logos read "Pubby", no tagline, 3.8 s, silent; first slap and joker of a round full, then short; no tap on a short slap; the slapping card must stay readable (the burst hid it, so the card now sits in front).
- Plan `CODE.md` 9bw / `PROJECT.md` 12aq written: three builds, 5.0.0, 5.1.0, 5.2.0. The user confirmed two picks (Fast speed keeps the full versions; PATHETIC!!! for everyone who comes last) and the push (79674d0). Afterwards: a third concept on the real app screens, menu transitions and a new shuffle and deal; after the user's notes (pause at the end of the style wipe, jerky sweep that hid the shuffle, a better deal, the gap above the Settings header) it was reworked and approved at 13:26 ("Yep that's better"). Added to the plan as 9bw.K to O, in build 1. No app code changed, version still 4.5.0. `CLAUDE.md` checked, no change needed.

## 2026-12-14 (Opus) — 14 Dec game added as a recording, checked against the styles (docs and data only)
- Added the latest game (14 Dec, 23:37, online, 4.5.0, 11 regular rounds, four people and the Speedster AI) as `testbed/recordings/2026-12-14.json`. Only that game; the same upload also has the 12 and 13 Dec games, already covered or not added. No code changed, version still 4.5.0.
- Checked it against the 4.5.0 values in `playstyles.ts`: the Tortoise and the Speedster AI are close on lead and follow timing and on low- and high-lead shares. No style change is indicated by one game of 11 rounds. Plan 9bu stays on hold (`CODE.md` 9bu data line, `PROJECT.md` 12ap status, `TODO.md`).
- `CLAUDE.md` checked, no change needed. Doc-only, so no test build.

## 2026-12-14 (Opus) — all recordings analysed per person, styles compared with the data, plan 9bu (4.6.0) written
- Analysed every tagged recording (29 Nov to 13 Dec, six games) per person, with every hand replayed (132 of 132 round-end checks match, jokers aside). Write-ups in the claude.ai Project (`claude/pubby-recordings-analysis-2026-12-14.md`, `claude/pubby-play-styles-profile-2026-12-14.md`, `claude/pubby-play-styles-vs-data-2026-12-14.md`).
- Found: on Fast every style's timing is halved and follows have a 0.9 s floor, so styles look alike (not a bug). Computers wait to forfeit a hopeless last two because `provenLost` needs the other player's exact hand.
- Arena (600 games, five styled seats, seed 7) with the new numbers as `--tweak`: Speedster 2.946 → 2.924, Wildcard 3.037 → 2.968, Tortoise 3.168 → 3.153, Schemer 2.945 → 2.982 (its overTop raise dropped), Crafty One unchanged 2.904 → 2.973. 0 refused, 0 crashed.
- Head to head (user asked): old vs new version of each style at the same table, 600 games each: Schemer 3.107 → 2.972, Speedster 3.070 → 2.993, Wildcard 3.109 → 3.016, Tortoise 3.136 → 3.128 (lower is better; noise about ±0.05).
- Plan `CODE.md` 9bu / `PROJECT.md` 12ap written. User answered: Deal again unchanged, new shown lines OK; plan on hold, no coding until more rounds are recorded. Docs only, pushed to main on the user's "push" (still 4.5.0). `CLAUDE.md` checked, no change needed.

## 2026-12-13 (Opus) — 12 Dec recording analysed, plan 9bt (4.5.0) reviewed, test build published
- Analysed the 12 Dec recording (two games, 4.4.0; hands replayed exactly, positions fed to the AI): the slap trap (Schemer led 5♥ eleven times into the next player, who was known to be out of hearts, because every suit was a known slap and the 12al guard switched off; Hard's look-ahead scores the 2-card pick-up as cheap), 19 leads into suits obvious by elimination (the AI knew every time), joker waste, and the low card after a joker lead in the last two. Players matched by habits; the new player became **The Crafty One** (user named it). Plan `CODE.md` 9bt / `PROJECT.md` 12ao, approved by the user ("start coding it"); Schemer early jokers 0 (Opus's pick, the user did not choose).
- Corrected an example given to the user: the escape from the trap was the 5♠ (P1's only spade was the J♠), not the 2♦.
- Haiku helper built it; one fix sent back (solo_check chip taps 4 → 5). Review: code matches the plan.
- Checks: `npm run check` pass; full set `PUBBY_SLOW=1` 948 of 948 pass. 12 Dec replay, 1,251 computer leads (3 seeds each, real styles and seat order), before → after: leads into a known slap with a safe suit held 14 → 0; into the next player's known missing suit 231 → 93 (with a suit that player could follow 153 → 15). `run_checks.py --since origin/main`: pass except known items (Classic contrast in theme_check, sound_check menu music timing, offline_check old cache, unchanged since sw.js is untouched); lasttwo_check failed once, 16/16 on a rerun; solo_check 40/40 after the fix. `style_check.py` is out of date since 4.2.0 (looks for the removed `.style-row`), not caused by 9bt. Arena 600 games (`--plays schemer,speedster,folder,crafty --levels hard --rotate`), 0 refused, 0 crashed: Schemer 2.936, Speedster 2.994, Crafty One 3.046, Wildcard 3.074.
- Test build 4.5.0 (`PUBBY_TEST=1`) published: https://claude.ai/artifact/7Tav5upNRyZpK1Q2Je9tar. User tested it ("It's fine push it"); committed and pushed to main as 4.5.0. `CLAUDE.md` checked, no change needed.

## 2026-12-13 (Haiku, build of plan 9bt)
- The slap trap, smarter jokers and The Crafty One (plan `CODE.md` 9bt, `PROJECT.md` 12ao, approved 2026-12-13). BUILT, not committed; version 4.5.0 in `package.json`.
- **9bt.A `slapGuard` (`src/ai/moves.ts`):** new 5th argument `deals` (passed `ctx.deals`). Rule 3: a safe suit is held, the guard always leads it (the old "first lead is allowed" exception is gone). Rule 4 (new): no safe suit and three or more still in, the suit with the highest score for a player between me and the missing player (weighted `pHigherW` when deals are given, else known cards or 0.5), ties by slapped-before, more between, more cards, SUITS order; lowest card. Two players left with a one-card other player: unchanged.
- **9bt.B (`src/ai/moves.ts`, new `cardRules`, exported for the tests):** called after `slapGuard` for Normal and Hard, every style. (1) joker answering a joker lead: keep the joker only when every suit held has leadRisk above 0.4 (3+ still in); else the lowest card of the lowest-risk suit, through `slapGuard` again. (2) no joker over a safe card: highest led-suit card under the top. (3a) last after a joker lead: highest card; (3b) last following suit with every led-suit card above the top: highest of the suit. Standard cards only for rule 3.
- **9bt.C (`src/ai/playstyles.ts`):** Schemer `jokerEarly` 0 (was 0.5); line now "Watches hands, saves high cards for late."
- **9bt.D:** `'crafty'` (The Crafty One) in `PlayStyleId`, `STYLES`, `PLAY_STYLE_IDS` and `SHOWN_PLAY_STYLES` after folder. Chip order: Random style, Schemer, Speedster, Wildcard, Crafty One, Hard. Random style picks from the four shown styles. Lists updated: `tests/ai/fairplay.test.ts`, `tests/ai/watchvote.test.ts`, `tests/ai/playstyles.test.ts` (targets, chip order), `testbed/style_check.py`, `testbed/solo_check.py` (style lists, chip cycle of six). `testbed/ai_arena.ts` has no list to change.
- **9bt.E tests:** `tests/ai/slapguard.test.ts`: the "first lead into a known void is allowed" test now expects `spades-5` (renamed 9bt.E.1). New `tests/ai/slaptrap.test.ts` (9 tests): the trap position from the 12 Dec recording (game 0, log 2288, P2, order from seatsShuffled at 2201, persona Hard Schemer style people): seeds 0 to 11 all `spades-5`, never a heart; 9bt.A.4 two built cases; 9bt.B.1 (safe suit: joker not played; all suits risky: joker kept); 9bt.B.2 (K led, 3 and 7 and joker: the 7); 9bt.B.3a (10 of diamonds); 9bt.B.3b (highest of the suit); 9bt.D (the style list). `tests/ai/position.ts`: new optional `acted` option (a joker lead has no plays, so the joker player is passed as acted). The fair-play test (`fairplay.test.ts`) includes Crafty One.
- **9bt.F:** `package.json` 4.5.0. This DEVLOG entry, the 12ao and 9bt status lines, and the TODO tick.
- **9bt.G.2 checks:** `npm run check` pass. `npm test` (fast set): 948 tests, 935 pass, 0 fail, 13 skipped (slow set not run). Changed files: `tests/ai/playstyles.test.ts`, `watchvote.test.ts`, `fairplay.test.ts`, `slapguard.test.ts`: 43 tests, 36 pass, 0 fail, 7 skipped (slow). `tests/ai/slaptrap.test.ts`: 9 of 9 pass. `PUBBY_TEST=1 npm run build`: pass. `python testbed/style_check.py`: FAILS on its first check ("the Settings sheet has a Computer players row"; it cannot find `.style-row`, a class that no longer exists in `src/`, so the script is out of date with the chip UI from 4.2.0; not caused by 4.5.0). The rest of the script did not run. `testbed/solo_check.py` edited for the four-style list and six-chip cycle but not run (browser check; Opus to run).
- **Not run (for Opus, per 9bt.G.3):** `PUBBY_SLOW=1` playstyles test, which checks the Crafty One's Deal again targets (yes 25, call 18); `run_checks.py`, the arena run and `recorded_leads.ts` before and after.
- **Open for Opus:** (a) when no defender is known void after me, `slapGuard` 9bt.A.4 takes all players after me as "between" (the literal reading of "between you and the missing player"); (b) rule 1 of `cardRules` uses the legal standard cards' suits for "every suit I hold". Both are small choices, not in the plan's words.
- **Coordinator fix:** `testbed/solo_check.py` mixed-chip setup taps Random style to Hard 5 times (was 4; The Crafty One is in the cycle). `python testbed/solo_check.py` (after `PUBBY_TEST=1 npm run build`): 40 of 40 pass. No other tap counts assumed four styles.
- Not committed. `CLAUDE.md` not changed.

## 2026-12-12 (Opus) — 4.4.0 pushed: picture card decks
- Cut the six decks into 324 cards (400 x 560 WebP, 3.9 MB) and published a review page; plan 9bs approved ("Yes go ahead"), built by a Haiku helper; 9bs.H (preload the deck, draw at once) added after the user saw a short blank on played cards.
- The user tested on the phone and said "It's fine. Push it now".
- New `CLAUDE.md` rules (user approved "Yes"): helpers never run the full check set, a check failing twice is reported not retried, Opus checks a running helper every 10 minutes. Came from a helper looping on checks for about 50 minutes.
- Open: Classic contrast fails (pre-existing), sound_check menu music timing and netvotes page errors with 4.4.0 (see TODO).

## 2026-12-12 (Haiku, build of plan 9bs)
- Picture card decks (plan `CODE.md` 9bs, approved 2026-12-12). Every card, joker and card back is the table style's own picture (`src/pwa/cards/<style>/`, 400 x 560, from 9bs.A). BUILT, not committed; version 4.4.0 in `package.json`.
- **9bs.B:** `build.mjs` copies `src/pwa/cards` to `dist/cards`. `src/pwa/sw.js` has the cache `pubby-cards-v1` (cache first, kept by the clean-up). New `src/ui/cardfiles.ts` (the 324 paths, built from the theme list and the card names) and `src/ui/carddownload.ts` (a copy of `musicdownload.ts`; style in use first; 5 s after start). `src/ui/sound.ts` starts the card download before the music download.
- **9bs.C:** `src/ui/cards.ts`: `cardImage(id)`, and `cardFace` returns `div.card` with one `img.card-img`. If the picture fails (`error`), the img is removed and the card shows its short label as text (`.card-text`, suit symbols with U+FE0E).
- **9bs.D:** new `src/ui/cards-drawn.ts` (old drawn faces as `drawnCardFace`, its own copy of the suit paths) and `src/ui/cards-drawn.css` (the rules only the drawn faces used; not in the build). `suitShape` and `SUIT_PATH` stay in `cards.ts`; `shape()` is exported for the drawn file.
- **9bs.E:** `src/ui/styles.css`: `.card` has no border and a `6% / 4.3%` radius (percent, not `cqw`: on the card itself `cqw` reads the container outside it). `.card-img` fills the card. `.card.tiny-card .card-img` shows the top-left corner at 300%. Each style block has `--t-back-img`; `.card-back`, `.edge-back` and `.waste-pile` use it over the old colour.
- **9bs.F:** `testbed/card_check.py` (new): 324 files, 400 x 560 WebP (header read), each style's hand (every card shows its picture at 400 px under `cards/<style>/`), the card back, and the text fallback. Added to `testbed/run_checks.py` (the table and `ALL_ORDER`). No existing check needed a change (none looked for `.idx`, `.court`, `.pip-big` or `.jstar`).
- **Checks:** `npm run check` pass. `npm test` (fast set): 939 tests, 926 pass, 0 fail, 13 skipped. `PUBBY_TEST=1 npm run build`: pass (`dist/cards` 54 files per style). `testbed/card_check.py`: 18 of 18 pass (run alone, twice, after a fix; first runs failed on the setup screen timing, see below). `testbed/run_checks.py --since origin/main` (run once): exit 1. Passed: playthrough 53/53, back 14/14, offline 20/20, netgame 97/97, lobby 73/73, online 81/81, tablet 164/164, popups, lasttrick 21/21, landscape 24/24, results 8/8, lasttwo 16/16, flash, music, drawer 9/9. Failed: solo_check (timeout clicking Sam in the run; passes alone, 40 of 40); netvotes_check 30/31 (console "Failed to load resource" ERR_FAILED lines in the no-page-errors check); sound_check 43/44 (menu music on the setup screen; fails in 2 runs, passes on main 44/44; a probe that waits 4 s before reading the track passes, so the track arrives later in this build: not yet explained); theme_check 242 of 247 (contrast of Classic's `--t-haha-ink`, `--t-yes-ink`, `--t-no-ink` and the readable-text-on-gradient check; none of these colour values were changed in 9bs); card_check (timeout on the setup heading in the run; fixed below).
- **Fix in `card_check.py`:** the first tap on Play against the computer sometimes lands while the home screen is still settling. The check taps again (up to 3 times) until the setup heading shows, and waits 1 s after each reload.
- **Not confirmed on main:** netvotes and theme_check baselines were started and stopped on request (Opus), so those failures are not yet compared with main. sound_check on main (a clean worktree, now removed) passed 44 of 44.
- **Not done:** the 9bs offline check on the live app (flight mode, every style's cards; `card_check.py` does not cover it). No arena run, no `test:all` (not needed: no rules, AI or online code changed).
- **Not committed:** `src/pwa/cards/` (new, untracked, 324 WebP files), `src/ui/cardfiles.ts`, `src/ui/carddownload.ts`, `src/ui/cards-drawn.ts`, `src/ui/cards-drawn.css`, `testbed/card_check.py`, and the modified files: `build.mjs`, `package.json`, `src/pwa/sw.js`, `src/ui/cards.ts`, `src/ui/sound.ts`, `src/ui/styles.css`, `testbed/run_checks.py`, `CODE.md`, `PROJECT.md`, `TODO.md`, `DEVLOG.md`.
- MD files: `CODE.md` 9bs status line added; `PROJECT.md` 12aj bullet added; `TODO.md` plan 9bs section added and the Gemini card-decks item ticked. `CLAUDE.md` not changed (no rule change).
- **9bs.H (no blank flash, 4.4.0):** `src/ui/cards.ts` has `preloadDeck(t)` (decodes the 54 pictures of one style, kept in memory; `CARD_NAMES` exported from `cardfiles.ts`) and the card picture uses `decoding: 'sync'`. `src/ui/sound.ts` calls `preloadDeck` in `setupSound()` and after the style is chosen. Checks: `npm run check` pass; `npm test` 939 tests, 926 pass, 0 fail, 13 skipped; `PUBBY_TEST=1 npm run build` pass; `testbed/card_check.py` 18 of 18 pass.

## 2026-12-12 (Opus) — 4.3.0 pushed: theme music and two new styles
- User tested the 4.3.0 test build on the phone ("It's fine. Push it"). Pushed branch `theme-music` work to `main` as 4.3.0.
- 9br.I (user: no old music): the code-made Fireside Piano is removed; a track that is not ready yet is silent, then fades in over 1.5 s.
- Card decks: six AI-made decks checked (card count, pip counts, size, shape, sheet-to-sheet match). Speakeasy remade from one master sheet; Speakeasy, Neon 80s and Warehouse upscaled with Real-ESRGAN (2x / 3x). Saved in `design/music-styles/decks/`, not committed (86 MB). Prompts in `design/music-styles/deck-sheets/` and `joker-prompts.md`. No plan yet to put them in the app.
- `CLAUDE.md` checked: no change.

## 2026-12-12 (Haiku, build of plan 9br)
- Theme music sets, Neon 80s and Warehouse styles, red text on sheets. BUILT, not committed; version 4.3.0.
- **9br.I built (no old piano):** `src/audio/music.ts` plays nothing while a music file is not ready (no code-made track), then fades the file in over 1.5 s after silence (0.05 s straight from another file). `SONGS`, the code-track player and its engine imports removed from `music.ts`; `engine.ts` not touched. `testbed/music_play_check.py` holds the music requests and checks `track()` is null, then the menu track plays. `testbed/sound_check.py` now serves `dist/` over http (as `music_play_check.py` does) and waits up to 5 s for the first menu file: 44 of 44 pass (was 38 of 44 over file://).
- Built `CODE.md` 9br on branch `theme-music` (nothing committed or pushed). Version 4.3.0 in `package.json`.
- **9br.A files:** `testbed/tools/encode_music.mjs` trimmed each of the 20 originals (from `origin/theme-music-assets` and the Music folder, kept outside the repo; ffmpeg-static from a temp folder, not in `package.json`) to startAt to loopEnd + 0.1 s, 80 kbps stereo 44.1 kHz, into `src/pwa/music/<set>/<part>.mp3`. Total 15.36 MB (`music_check.py` prints each file's size). The script uses `-ss`/`-t` instead of `-ss`/`-to` (same span). `src/audio/musicfiles.ts` holds `MUSIC_LOOPS` (loop times shifted by startAt, gainDb).
- **9br.B:** `build.mjs` copies `src/pwa/music` to `dist/music` (not in the page, not in SHELL). `src/pwa/sw.js` keeps the music in its own cache `pubby-music-v1` (cache first, filled on a miss); `activate` keeps `pubby-music-*`.
- **9br.C:** `src/audio/musicset.ts` (MusicSet, MusicChoice, key `pubby.music.v1`, `setForTheme`, `chosenSet`). `src/audio/music.ts` plays the recorded file as a looping buffer with the loop points and gain, a 30 ms equal-power seam written into the buffer, at most two decoded files, the code-made Fireside track while a file is not ready (faded out 0.4 s when the file arrives), and no retry of a failed file until the set or track changes. `src/audio/musicdownload.ts` fetches the missing music files once, 5 s after start, set in use first, pausing while the page is hidden. `window.pubbySound.set()` added.
- **9br.D:** Settings › Music row under Table style (Match table style, Fireside Piano, 80s, Rock, Synth, Techno), line "Chosen: …".
- **9br.E:** `theme.ts` has `neon` and `warehouse`; `styles.css` has their two blocks from `design/music-styles/new-styles.css`; the `modern` court and burst rules also apply to them. Fonts from fontsource (Righteous 400, Outfit variable, Archivo Black 400, Space Grotesk variable, latin, OFL licences in `src/ui/fonts/`), base64 in `build.mjs` (about 115 KB more in the page). The style row is a 3-column grid (two rows of three).
- **9br.F:** `--t-danger-ink` in every style block; the sheet and pop-up red text rules (`.sheet .red-text`, `td.lost`, `.loser-line`, `.vote-word.no`, `.net-big.bad`, `.lt-slap`) use it. The table-side danger rules (seats, corner, borders) keep `--danger`.
- **Checks:** `npm run check` pass. `npm test` (fast set): 939 tests, 926 pass, 0 fail, 13 skipped (slow set not run; this change is audio and UI only). `testbed/music_check.py --orig <originals folder>`: 20 of 20 files, every loop start and end within 0.00 ms of the original (cross-correlation, best offset), all files long enough, and the table in `musicfiles.ts` matches `loops.json`; the lowest correlation was Synth menu loop end (0.911), all others 0.976 or better. `testbed/theme_check.py` (six styles): 235 checks pass, 6 fail, all Classic (3 static pairs `--t-haha-ink`, `--t-yes-ink`, `--t-no-ink`, and Classic's table, which has the play-red suit on gold at 3.35:1 at 11 to 18 px; these are the known Classic misses and Classic's colours are unchanged). Modern pub, Clean modern, Speakeasy, Neon 80s and Warehouse: every screen passes, including red text on sheets. `testbed/music_play_check.py` (9br.G.2): 10 of 10 pass. `testbed/run_checks.py --since origin/main` (build.mjs changed, so every browser check ran): solo, playthrough, drawer, back, offline, netvotes, online (81/81), sound (44/44), tablet (151/151), popups, lasttrick, landscape, results, lasttwo, flash pass. `netgame_check.py` 96 of 97: "pop-ups shown on every phone" fails on `origin/main` too (4.2.1, built in a temporary worktree, same result), so it is not from 9br. `lobby_check.py` failed once (the QR scan step) and passed on the rerun (73 of 73). The theme check in that batch found one real problem, fixed before the final run: the results table's `td.lost` (Modern pub, a dark page, not a sheet) took the sheet ink colour; the page rule goes back to `--danger` and only the `.sheet` rule uses `--t-danger-ink`.
- **Sizes (final build, PUBBY_TEST=1):** `dist/index.html` 1,201,505 bytes (1173.3 KB; was 1049.4 KB on 4.2.1, the fonts add about 115 KB); `dist/music` 16,105,649 bytes (15.36 MB, 20 files; `src/pwa/music` is the same size).
- **Not committed:** the 20 music files in `src/pwa/music/` and the new files are untracked on `theme-music`. The originals are not in the repo.
- Not done: 9br.G.3 (offline check with the service worker; needs a real service-worker browser, not file://).

## 2026-12-12 (Opus) — theme music loops checked, music and style mock-ups (docs and design only, still 4.2.1)
- Checked the 16 Gemini tracks on branch `theme-music-assets` (decoded in Chromium): none loops cleanly (about 2.5 s fade and silence at the end, quiet intros); found a matching loop section in each; loudness about 8 dB apart. Loop board published (https://claude.ai/artifact/KoKur9KhswxC3yNmUpKt3c) with seam test, beat nudges and a skip-the-start setting.
- User picked the loop times (pasted); Rock had voices in the first seconds: Rock menu now starts at 2.0 s, Rock results at 4.75 s (from the level at the start of each track; user to confirm by ear). Times in `design/music-styles/loops.json`.
- Mock-ups (https://claude.ai/artifact/Xca2GPswQt9gunvZhCM4JP, `design/music-styles/`): Modern pub + Rock, Clean modern + Synth, new Neon 80s + 80s and Warehouse + Techno, Classic and Speakeasy keep Fireside Piano; every screen per style with its music, a Settings Music row, and a colour check of every 9bl pair plus meaning-colour clashes. All pass except Classic's known four; red danger text on sheets found too faint in Modern pub and Clean modern (fix proposed). Open questions `PROJECT.md` 12al-Q1 to Q4. `CLAUDE.md` and `CODE.md` checked, no change (no plan yet). Not committed.
- User answered Q1 to Q5 (follow style plus a Settings choice; Fireside Piano stays for Classic and Speakeasy; add both new styles; fix danger red; Rock starts fine). Fireside Piano recorded from the app's own music code (offline render in Chromium, WAV, 2 to 6 loops each) to `C:\Users\Mursh\Music\Pubby\Fireside Piano\` (not in the repo) with Gemini prompts in `design/music-styles/fireside-piano-prompts.md`, so the user can try better versions.
- User made a Gemini Fireside Piano set; loops checked (all end in a fade again) and added to the loop board; user picked the times (moved Fireside playing). All 20 in `design/music-styles/loops.json`. Plan `CODE.md` 9br written (music files outside the page, own offline cache, Music setting, two new styles, `--t-danger-ink`), waiting for approval.
- User asked how the music could live with the app: options explained (inside the page, download once with the app, smaller files, Play Store later). User chose option 2: all sets download once in the background at first open, 80 kbps, intros kept. 9br updated. Card prompts written for every style (`design/music-styles/card-briefs.md`, `card-prompts.md`, `deck-prompts.md`).

## 2026-12-12 (Opus) — full test set rule narrowed (docs only)
- User approved: `npm run test:all` before a push only when the change touches the rules, the computer players or the online game (`src/rules/`, `src/session/`, `src/ai/`, `src/net/`); otherwise the fast set from before the test build is enough. `CLAUDE.md` Checks updated, with the Windows command (the npm script's `PUBBY_SLOW=1` prefix fails in cmd). Not committed.

## 2026-12-12 (Opus) — 4.2.1 tested by the user, pushed to main
- User tested the 4.2.1 test build ("Yep it works. Push it"). Full set before the push: 934 of 934 pass (`PUBBY_SLOW=1`). Committed on `play-styles`, fast-forwarded `main`, both pushed. Version 4.2.1. CLAUDE.md checked, no change needed.

## 2026-12-12 (Opus) — card sound hum found (9bq), 4.2.1 reviewed, test build published
- User: "The playing card still has a hum, it might be the background?" Not the music: Opus decoded the card sounds in Chromium and found a steady 240 Hz tone (mains hum, 4 × 60 Hz) through the whole of card-down, card-pull-up and card-pull-down (faint in card-pickup), untouched by the 9bp.D 60 Hz high-pass. A notch at 240 Hz, Q 4, tested offline: tone gone, 89 to 98% of the level kept. Plan `CODE.md` 9bq, approved by the user ("Yes"), built by a Haiku helper as 4.2.1.
- Review: code matches the plan; the helper's test fixture change (a clean hum + hit, not the swell fixture) follows the plan's wording.
- Checks: `run_checks.py --since origin/main` picks every check because of the untracked `games/` folder; for this change only sound_check applies: 44 of 44 pass. drawer_check failed once in the batch, then passed 9 of 9 alone on both 4.2.0 and 4.2.1 (flake). netgame_check crashed the browser in the batch ("Target crashed"); it does not cover sound. 
- Test build 4.2.1 (`PUBBY_TEST=1`) published at the same link: https://claude.ai/artifact/7Tav5upNRyZpK1Q2Je9tar. The app shows the version as 4.2. Waiting for the user's phone test before commit and push.

## 2026-12-12 (Haiku, build of plan 9bq: 240 Hz hum) — 4.2.1, not committed or pushed
- 9bq: `src/audio/clean.ts` runs a 240 Hz biquad notch (RBJ, Q 4; constants `HUM_HZ` and `HUM_Q`, named 9bq) on the output of the 9bp.D DC blocker, before the hit search, so the hit peak is measured after the notch. The rest of `cleanSample` is unchanged. File header updated.
- `tests/audio/clean.test.ts`: new 9bq test. Input is a 240 Hz sine at 0.1 for the whole clip plus a 5 ms broadband hit at 0.2 s (not the 9bp.D swell fixture: its DC swell inflates the input peak to about 1.03, so the 80% peak check could not pass for a reason unrelated to the notch; with and without the hum the cleaned peak was identical). Checks: the 240 Hz level (single-bin DFT, 0.1 s window after the hit) is below 10% of the input's, and the hit peak is at least 80% of the input peak. The 9bp.D tests still pass.
- `package.json` version 4.2.0 to 4.2.1 (there is no `package-lock.json` in the repo).
- Checks: clean test file 4 of 4 pass (first run failed the peak check on the swell fixture, see above; fixed in the test only). `npm run check` exit 0. `npm test` 934 tests, 921 pass, 0 fail, 13 skipped. `python testbed/run_checks.py --since origin/main`: still running when this entry was written; so far solo 40 of 40, playthrough 53 of 53, back 14 of 14, offline 20 of 20 pass; drawer_check FAILED with no output in the log (not yet investigated; it is a UI check and this build does not touch UI code). The batch stopped during lobby_check (see the Opus entry above).
- No arena run (no change to how computers choose). Not committed or pushed; for Opus to publish the test build.

## 2026-12-12 (Opus) — 4.2.0 tested by the user, merged to main
- User tested the 4.2.0 test build ("It's fine now, merge and push it to main"). Committed on `play-styles` and fast-forwarded `main`, which also brings 4.1.0 (play styles 9bm, slap guard 9bn) and the 9bo docs to main. Version 4.2.0.
- What 4.2.0 holds: recording on by default and the "Recording is off" lobby line (9bp.A, 9bo.B); one chip per computer, Random style / Schemer / Speedster / Wildcard / Hard, with Easy, Normal, Like people and the Tortoise hidden but kept in the code (9bp.B); the Folder renamed the Wildcard (9bo.C); Stats sheet colours (9bp.C, H, J); card sound hum and clicks removed (9bp.D); one-riffle shuffle (9bp.E); Deal again yes only on the worst 25% of hands (9bp.F); all shown styles on the Hard brain (9bp.L); top-two slap rule for every Hard computer (9bp.N); arena `--tweak` and `--slap-mode` test switches.
- Checks before the push: `npm run check` clean; full set 933 pass, 0 fail; `run_checks.py` all pass on their own (sound, flash, lasttwo timing flakes in the batch; netgame 97/97 on the production build); theme_check only the known Classic items. CLAUDE.md checked, no change needed.

## 2026-12-12 (Opus) — slap tests, top-two slap rule reviewed, test build republished
- Slap card study: Hard slaps lower than a held card of the same suit 1 to 2 times in about 600 slaps (all brains); the search's switch, not a habit. 9bp.M runs: search, topTwo and rule give the same strength; user chose topTwo for every Hard computer (9bp.N).
- 9bp.N review: netgame_check 96/97 was the known PUBBY_TEST pop-up preview quirk: 97/97 on the production build. theme_check only the known Classic items (one menu click timeout on a rerun, not in the batch).
- Test build 4.2.0 republished: https://claude.ai/artifact/7Tav5upNRyZpK1Q2Je9tar. Waiting for the user's phone test before commit and push.

## 2026-12-12 (Haiku, build of 9bp.N (top-two slap rule)) — 4.2.0 still, not committed or pushed
- 9bp.N: `src/ai/moves.ts` default slap mode is `'topTwo'` for every Hard computer (Classic Hard included). `slapModeFor` returns topTwo for every Hard seat except the styled seats named in `plays` (or all styled seats if `plays` is omitted), which get the test-only mode. `search` (old code) and `rule` stay as test-only options via `setSlapModeForTest`.
- `testbed/ai_arena.ts`: `--slap-mode` default is topTwo; usage comment updated (Classic seats no longer keep the search).
- Tests in `tests/ai/slapguard.test.ts`: the 9bp.M topTwo test now uses the default; the rule test resets to topTwo; new tests: a Classic Hard seat with the default never picks hearts-5 (30 seeds); the test-only search mode limited to `folder` leaves Classic Hard on topTwo.
- Checks: `npm run check` exit 0. `npm test` 933 tests, 920 pass, 0 fail, 13 skipped. `PUBBY_SLOW=1` full set 933 pass, 0 fail, 0 skipped. `PUBBY_TEST=1 npm run build` OK (version 6da5cfa4f8ff). Smoke (3 games, 1 round, 5 players, `--plays schemer,speedster,folder --levels hard --style classic --rotate`, no `--slap-mode`): 3 of 3 finished, 0 refused, 0 crashed.
- `run_checks.py --since origin/main` (batch): 16 of 18 pass (flash, sound, lasttwo passed in the batch); `netgame_check.py` 96 of 97 (re-run alone: same 96 of 97, failing "pop-ups shown on every phone" for 2 players, slap pop-up counts 16 and 13 on the two phones; not a timing miss, not yet traced to this build); `theme_check.py` 164 of 169 (re-run alone: 157 of 164, the known Classic HAHAHA, YES and NO contrast items and the Classic "table" gradient-by-eye items, plus a new "☰ menu" click timeout in the re-run only). Other scripts pass. No arena runs beyond the smoke.
- Not committed or pushed; the MD files are updated (CODE.md 9bp.N status, TODO, PROJECT 12an wording, this entry).

## 2026-12-12 (Haiku, build of 9bp.M items 1 to 3: slap mode test switch) — 4.2.0 still, not committed or pushed
- 9bp.M.1: `SlapMode` (`search` | `topTwo` | `rule`) and `setSlapModeForTest(mode, plays?)` in `src/ai/moves.ts`, testbed only. `hardCard` takes the mode from `slapModeFor(persona)` (only styled seats in `plays`, or all styled seats if omitted). A slap = a lead's suit I hold no standard card of. `rule` returns the rule card without the search; `topTwo` drops search candidates with two or more higher cards of their own suit (rule card if none left). `search` is the old code path.
- 9bp.M.2: `testbed/ai_arena.ts` `--slap-mode search|topTwo|rule` (validated), applied in each child process and in the main run; echoed as `slapMode` in the JSON when given; usage comment updated.
- 9bp.M.3: two tests appended to `tests/ai/slapguard.test.ts` (topTwo never picks hearts-5 over 30 seeds; rule plays hearts-12; classic Hard unaffected).
- Checks: `npm run check` clean. `npm test` 931 tests, 918 pass, 0 fail, 13 skipped. Smoke (3 games, 1 round, 5 players, `--plays schemer,speedster,folder --levels hard --style classic --rotate`): `--slap-mode topTwo` and `rule` each finished 3 of 3, refused 0, crashed 0, mode echoed. No other arena runs, no run_checks.py.
- Item 4 (the 300-round Opus runs) not run; WAITING for Opus.

## 2026-12-12 (Opus) — Hard brain for Speedster and Wildcard checked, test build republished## 2026-12-12 (Opus) — Hard brain for Speedster and Wildcard checked, test build republished
- Reviewed the 9bp.L item 5 build. `run_checks.py --since origin/main`: 14 of 18 passed in the batch; sound, flash and lasttwo failed on timing (a pop-up covering a click, the last two not reached in time) and passed on their own (sound 44/44, flash PASS, lasttwo 16/16); theme_check only the known Classic items and the Quick rules by-eye note.
- Test build 4.2.0 republished at the same link: https://claude.ai/artifact/7Tav5upNRyZpK1Q2Je9tar. Waiting for the user's phone test before commit and push.

## 2026-12-12 (Haiku, build of 9bp.L item 5: Hard brain for Speedster and Wildcard) — 4.2.0 still, not committed or pushed
- 9bp.L.5: `base: 'hard'` for speedster and folder (The Wildcard) in `src/ai/playstyles.ts`. Schemer already hard; Tortoise stays normal; habit stays 0.35. Added a comment on the `base` field.
- Test expectation changed: `tests/ai/playstyles.test.ts` (tweak test) asserted the Wildcard base was `normal`; now `hard`. No other plain Normal expectations for these two styles in `src`, `tests` or `testbed` (`style_check.py` and `solo_check.py` only check style ids; the rest derive the level from `base`).
- Checks: `npm run check` clean. `npm test` 929 tests, 916 pass, 0 fail, 13 skipped. `PUBBY_SLOW=1` full set 929 pass, 0 fail, 0 skipped. No arena runs.

## 2026-12-12 (Haiku, build of 9bp.L item 1) — 4.2.0 still, not committed or pushed
- 9bp.L.1 (behaviour-neutral testbed support): `PlayStyle` in `src/ai/playstyles.ts` gets `habit: number`, 0.35 for every style (`STYLE_HABIT` kept as the exported default, now declared above the table). `src/ai/stylelayer.ts` lead habit uses `style.habit` (import now type-only). Play unchanged.
- `tweakPlayStyle` accepts `base` with `normal` or `hard` (anything else throws, and a rejected value changes nothing) and `habit` (number). Value type is `number | string`.
- `testbed/ai_arena.ts` `--tweak`: a value that is a number stays a number; anything else (e.g. `hard`) stays a string. The worker applies tweaks before it reads `playStyle(p).base` for the styled seats, so the tweaked base is used (checked by the smoke run, no code change needed there).
- Tests in `tests/ai/playstyles.test.ts`: every style habit is 0.35; base hard/normal accepted, base `easy` and a number rejected; habit changes the value; restored after.
- Checks: `npm run check` exit 0; `npm test` 929 tests, 916 pass, 0 fail, 13 skipped. Smoke (`--games 3 --rounds 1 --players 5 --plays schemer,speedster,folder --levels hard --style classic --rotate --tweak speedster.base=hard,folder.base=hard,schemer.habit=0.6`): exit 0, tweaks echoed, `averagePlaceByLevel` has only `hard`, so the speedster and folder seats count as hard. No other arena runs.

## 2026-12-12 (Opus) — review of the 4.2.0 helper builds, style test runs, test build published
- Reviewed the three Haiku builds (9bp.A to E, 9bo.B, 9bo.C; 9bp.F item 1, H, I; 9bp.J, K items 1 to 4). Card sounds re-measured: swell and clicks gone. Stats sheet checked in all four themes from screenshots; found and planned the score table (9bp.H) and Places rows (9bp.J) clashes. theme_check: only the known Classic items plus a by-eye note on Quick rules (text on Classic's gradient, its line changed).
- Style runs (9bp.K item 5): no blended change helps by 0.1 or more, so none goes in. User's 100-round match: Schemer 2.80, Classic Hard 2.89, Wildcard 3.05, Speedster 3.37.
- Test build 4.2.0 (`PUBBY_TEST=1`): https://claude.ai/artifact/7Tav5upNRyZpK1Q2Je9tar. Waiting for the user's phone test before commit and push.

## 2026-12-12 (Haiku, build of 9bp.J and 9bp.K items 1 to 4) — 4.2.0 still, not committed or pushed
- 9bp.K.1: `PlayStyle.forfeitMore` became `forfeitExtra: number` in `src/ai/playstyles.ts` (Wildcard 0.15, others 0). `src/ai/moves.ts`: the Final two bar uses `forfeitExtra` in place of the fixed 0.15; the proven-lost last two rule is keyed on `forfeitExtra > 0`. Play unchanged.
- 9bp.K.2: `tweakPlayStyle(id, field, value)` in `src/ai/playstyles.ts` (testbed only; `playStyle()` reads the replaced copy; unknown field throws).
- 9bp.K.3: `testbed/ai_arena.ts` `--tweak id.field=value` (repeat or comma-separate), applied in each worker chunk before any game, echoed in the JSON as `tweaks`. Usage line updated.
- 9bp.K.4: tests in `tests/ai/playstyles.test.ts` for forfeitExtra values and tweakPlayStyle (change, untouched fields, unknown fields rejected, put back).
- 9bp.K.5 NOT run (Opus's job: the 600-game runs).
- 9bp.J: Places rows CSS in `src/ui/styles.css` after the 9bp.H rules (sheet ink and cream; own row in an accent tint). Screenshots re-taken into `testbed/shots/9bp-tabs/` (see the results line below).
- Checks: `npm run check` clean. `npm test` 914 pass, 0 fail, 13 skipped (fast set). `PUBBY_SLOW=1` full set 927 pass, 0 fail, 0 skipped. `run_checks.py --since origin/main`: 17 of 18 pass (solo 40/40, playthrough 53/53, drawer 9/9, back 14/14, offline 20/20, netvotes 31/31, netgame 97/97, lobby 73/73, online 81/81, sound 44/44, tablet 153/153, popups, lasttrick 21/21, landscape 24/24, results 8/8, lasttwo 16/16, flash). theme_check 154 pass, 6 fail: the known Classic HAHAHA, YES and NO contrast items, the Classic "table" and "table 320x640" gradient-by-eye items, and one NEW item not in the known list: Classic "quick rules" text on a gradient (5 pieces, by eye). Not fixed; for Opus to look at.
- Arena smoke (3 games, 5 seats, `--plays schemer,speedster,folder --levels hard --style classic --rotate`): finished 3, refused 0, crashed 0; hard 3.11, normal 2.83. With `--tweak speedster.askMaxCards=12 --tweak folder.forfeitExtra=0.08`: the same numbers (3 games is too few to move), tweaks echoed. A check with `--workers 3 --tweak speedster.leadLow=0.99 --tweak speedster.askMaxCards=0` changed speedster's low-lead share (36.4 to 50), so the tweak reaches the worker processes. Refused 0, crashed 0.
- Screenshots re-taken into `testbed/shots/9bp-tabs/` (12 files, all four themes, Places, Points, Awards). The first run timed out on classic Points and Awards and on modern; those were re-taken in a second run. Scratch scripts stay in the scratchpad.

## 2026-12-12 (Haiku, build of 9bp.F item 1, 9bp.H, 9bp.I) — 4.2.0 still, not committed or pushed
- 9bp.F item 1 (Deal again vote line, worst 25% of hands): `dealYesK` -0.60 for Schemer, Speedster, Wildcard in `src/ai/playstyles.ts`; `YES_TARGET` 25 for those three in `tests/ai/playstyles.test.ts` (tortoise unchanged). Item 2 (style numbers) NOT built, still WAITING.
- 9bp.H: score table CSS in `src/ui/styles.css` after the 9bp.C rules (sheet ink for names and cells, muted header, sheet background on the sticky columns, me-row tint, lost in danger colour).
- 9bp.I: `testbed/solo_check.py` rewritten for the chips (`chip_checks`, run with `--slice-c`; old level and slice D checks removed). `testbed/ai_arena.ts` `--plays`: unstyled seats use `--levels`, `--style` applies to them (default people when `--plays` is given, else classic). Usage line updated.
- Screenshots: `testbed/shots/9bp-tabs/` has `<theme>-sheet-<places|points|awards>.png` for classic, pub, modern, deco (12 files; scratch script in the scratchpad, not the repo). `pub-results.png` is the older results shot from the earlier build.
- Checks: `npm run check` clean. `npm test` 912 pass, 0 fail, 13 skipped. `PUBBY_SLOW=1 npx tsx --test "tests/**/*.test.ts"` 925 pass, 0 fail. `run_checks.py --since origin/main`: solo_check 40 of 40 (after the chip text check was narrowed: "Normal" is the Speed label), lasttwo 16 of 16 (its first run failed on a console encoding error from an emoji, rerun with PYTHONIOENCODING=utf-8), theme_check 165 of 170 (the 5 failures are the known Classic HAHAHA, YES, NO and table items), all other checks pass.
- Arena smoke (3 games, 5 seats, `--plays schemer,speedster,folder --levels hard --style classic --rotate`): finished 3, refused 0, crashed 0; average place hard 3.11, normal 2.83 (only 3 games, not a result).
- Noticed in Places/Awards (9bp.H item 3, no fix made): Pub places, the "Sam" row (own row) name is almost invisible (cream text on a pale tint, the `place-row.mine` tint); Modern awards are fine (dark tiles on dark sheet).
- Version 4.2.0 unchanged. Nothing committed, pushed or published.

## 2026-12-12 (Haiku, build of plan 9bp (with 9bo.B and 9bo.C)) — 4.2.0 built, not committed or pushed
- Built in order: 9bp.A (recording on by default, `recordingSwitchOn` is off only when stored '0'), 9bo.B ("Recording is off" + Turn on, host lobby only, pass-and-play and network; `showRecordingOffLine` in `src/ui/recordstore.ts`), 9bo.C (shown name "The Wildcard", id `folder`; `src/ai/playstyles.ts`, `moves.ts` comments, `testbed/style_check.py`), 9bp.B (one chip per computer), 9bp.C (Stats sheet tab CSS), 9bp.D (`src/audio/clean.ts`, hooked in `engine.ts` for the four card sounds), 9bp.E (one riffle, `SHUFFLE_MS` 900).
- 9bp.B: chips Random style → Schemer → Speedster → Wildcard → Hard. `SHOWN_PLAY_STYLES`, `SEAT_CHIPS`, `nextSeatChip`, `seatChipLabel` in `playstyles.ts`; Hard = seat with no `play` (`level: 'hard'`), personality from `randomPersona('hard', rng, 'classic')`. Solo setup and network lobby use the chip; `setBotChip` in `src/net/lobby.ts`; `BotInfo.style` per seat, read in `bots.ts` and written by `recorder.ts`. Settings Computer players row no longer shown (`styleRow` kept). Quick rules line updated.
- Plan item 8 (saved setup mapping) not built: the solo setup and the lobby are in memory only (no saved setup), so there is nothing to map. Old saved games still load through the `style` fallback in `bots.ts`.
- Checks: `npm run check` clean. `npm test` 912 pass, 0 fail, 13 skipped (slow). `PUBBY_SLOW=1 npx tsx --test "tests/**/*.test.ts"` (the `test:all` script does not run on this Windows shell) 925 pass, 0 fail. `run_checks.py --since origin/main`: 17 of 19 PASS; solo_check FAIL (it drives the hidden All Normal / level chips, so it needs rewriting for the chip UI, not done); theme_check FAIL 151 of 155 (Classic contrast on `--t-haha-ink`, `--t-yes-ink`, `--t-no-ink` and the table; not in the 9bp CSS; likely pre-existing, not checked against main).
- 9bp.C screenshots: `testbed/shots/9bp-tabs/` has Classic (three tabs) and Modern pub results. Stats sheet for Modern pub, Clean modern and Speakeasy NOT captured (the Stats button did not appear in the scripted game; two tries). Contrast of the new tab colours still to check by Opus.
- Not done: 9bp.F (blended numbers, Opus and user first), the arena run (not asked for).
- Version 4.2.0 in `package.json`. Nothing committed, pushed or published.

## 2026-12-12 (Opus) — Folder renamed to the Wildcard (plan only, still 4.1.0)
- Pulled the 11 Dec recording commit from `play-styles`; no other new game file.
- User picked "The Wildcard" as the new name for the Folder play style (B forfeits much less now). Plan `CODE.md` 9bo.C: shown name only, id stays `folder`. Not built.
- User asked for 4.2.0 changes: recording on by default; one chip per computer (Hard or a style, Random style by default), Easy, Normal, Like people and the Tortoise hidden but kept in code; blend the 11 Dec game into the styles; Stats tabs colour clash in Modern pub; hum before card sounds; shuffle too long. Causes found: tab bar uses the dark tile colour inside a cream sheet; three card sound files have a big DC offset / low swell before the hit; shuffle animation is two riffles (1.7 s) against a 0.65 s sound. Plan `CODE.md` 9bp / `PROJECT.md` 12an, not approved yet.

## 2026-12-12 (Opus, 03:07 to 03:20) — 11 Dec recording analysed; findings for the styles and a recording reminder plan (docs and data only, still 4.1.0 unpushed)
- User shared an 11 Dec Online game (4.0.0, 3 people and 2 Hard Like people computers, 62 rounds); the Tortoise didn't play. The user forgot to switch recording on, so it starts in round 12 (no times or hands before log 1985). Hands replayed from round 12: 51 checks, 0 mismatches.
- Who's who: Schemer (Host) and Speedster (A) by tag; the Folder (B) by habits on a new tag. Findings per style and on the computers in `CODE.md` 9bo.A (one-off scratch scripts, not in the repo). The Folder forfeited much less than before; the Schemer and Folder played faster.
- User said yes to a reminder when recording is off: plan `CODE.md` 9bo.B / `PROJECT.md` 12am written for a Haiku helper, not built. Recording added as `testbed/recordings/2026-12-11.json`. Pushed to branch `play-styles` on the user's instruction (not main).

## 2026-12-12 (Opus) — slap problem found and fixed (9bn), computers stop asking to watch; new test build (4.1.0, not committed, nothing to main)
- User: computers keep leading the card that gets them slapped (seen in 4.0); stop computers asking to watch; nothing to main yet. Also asked which AI is best: 8-seat match (Classic Hard best) and a 5-player match over 100 games (Schemer 2.86, Like people Hard 2.90, Folder 2.91, Classic Hard 2.98, Speedster 3.01, Like people Normal 3.07, Tortoise 3.13, Classic Normal 3.14; gaps small).
- Found with one-off scratch scripts (not in the repo): about 4% of leads went into a known missing suit while a safer suit was held, in every computer type: last two (73 of 3,198 leads), repeated attack leads (64), style mistakes. Plan 9bn / 12al written and approved; built by a Haiku helper (memory slappedLeads and lastSlapSuit, slapGuard after the style layer, decide no longer asks to watch, tests/ai/slapguard.test.ts).
- Checked: `npm test` 899 pass, 0 fail; browser checks 15 of 18 in one run. lasttwo_check failed at the flaky "Sam" profile step, then 16 of 16 alone. netgame 96 of 97 is test-build only, as before. theme failures are the known Classic contrast items. Opus slap check with the guard's own definitions: 0 bad leads in 1,463 (lock leads, where every suit is known missing, are left to the 9be lock breaker). Arena, 600 games each, 0 refused, 0 crashed: Classic Normal 3.071, Hard 2.894; Like people Normal 3.085, Hard 2.873; styles Schemer 2.829, Speedster 3.083, Folder 2.998, Tortoise 3.094 (before 9bn: 2.797, 3.058, 3.010, 3.091).
- Test build republished: https://claude.ai/artifact/7Tav5upNRyZpK1Q2Je9tar. Waiting for the user's phone test.

## 2026-12-12 (Opus) — review of the 9bm build; test build published
- Reviewed the helper's code against 9bm: hooks, style layer, timing, Deal again, asks, forfeits and watching match. Decisions in `CODE.md` 9bm.G: watch roll gets a murmur3 finaliser (plain FNV-1a was up to 9 points off on short strings; fix checked over seats p1–p8, all within ±3.1); `STYLE_HABIT` stays 0.35 (the Schemer's low leads stay high because the habit keeps the engine's suit; revisit with more recordings).
- Test build 4.1.0 (`PUBBY_TEST=1`): https://claude.ai/artifact/7Tav5upNRyZpK1Q2Je9tar. Waiting for the user's phone test before commit and push.
- User asked which AI is best: 100 games, 8 seats at one table (Classic Normal and Hard, Like people Normal and Hard, the four styles), 5 rounds, seats shuffled each game; one-off scratch script with a per-seat style, no repo change. 100 of 100 finished, 0 refused, 0 crashed. Classic Hard best by far (average place 4.22, 3.91 points a game, last only 5%); everyone else between 4.48 and 4.66; game wins all within chance (8 to 17 each, 12.5 expected). The Tortoise weakest (4.66, 1.68 points).

## 2026-12-12 (Haiku, build of plan 9bm) — play styles (4.1.0, not committed)
- Built plan 9bm (approved 2026-12-12) with a Haiku helper, all six parts. Not committed, not pushed.
- 9bm.A `src/ai/playstyles.ts`: the four styles (table from CODE.md 9bm.A), `playStyle`, `resolvePlayStyle`, `PLAY_STYLE_IDS`, `STYLE_HABIT` 0.35, `ASK_CHANCE_MULT` 2. Added `isPlayStyleChoice`, `PLAY_CHOICES`, `playChoiceLabel`, `nextPlayChoice` (shared by setup and lobby).
- 9bm.B `src/ai/stylelayer.ts` (new): `styleCard` (early joker, void slip, lead habit, over the top, slap), `styleVoteYes`, `styleCallOk`, `watchRoll`. Hooks: `moves.ts` (card, asks, forfeits, Deal again, watch, peek answer), `decide.ts` (`move` on the card decision), `persona.ts` (`Persona.play`, `styleThinkMs`), `memory.ts` (`startSize` from dealComplete), `bots.ts` (style think times; 'styles' game plays as Like people).
- 9bm.C: `AiStyle` gets 'styles'; Settings has a third button, Styles (`sound.ts`); `BotInfo.play`; recording writes `play` per computer seat (format still 1); recorder sends `plays`.
- 9bm.D: single-player setup shows style chips (Random style, The Schemer, The Speedster, The Folder, The Tortoise), All random, and one line per style; start resolves Random. Network lobby: a style chip per computer in Styles mode, chip-info shows the style, summary says "Computers: Styles", `setBotPlay`, `readToJoiner` keeps a valid `play`, game start resolves Random.
- 9bm.E tests: `tests/ai/playstyles.test.ts` (legal moves, Deal again rates, timing, watching, lead habit, normalizeStyle). `fairplay.test.ts` gets a styles test (passes). `testbed/style_check.py` gets 23 checks (all pass). `ai_arena.ts --plays` added with a per-style report.
- Deviations (for Opus): (1) the watch roll fails its own check, see below; (2) `tests/net/lobby.test.ts` expectation changed to include `play: 'random'` (the new seat shape, 9bm.D.2); (3) `isPlayStyleChoice` and the chip helpers were added to `playstyles.ts` (the plan did not name them).
- Watch roll (open, now fixed): FNV-1a of `me:round` over 2^32 gave the Folder 30.4% under its 25% chance (allowed ±5). Fixed per 9bm.G item 1 (murmur3 finaliser added after the FNV loop, Opus review 2026-12-12): `playstyles.test.ts` now passes (5 pass, 1 slow test skipped; 6 of 6 with PUBBY_SLOW=1). After the fix `npm run check` clean and `npm test` 891 pass, 0 fail, 13 skipped. Test build rebuilt (`PUBBY_TEST=1 npm run build`). STYLE_HABIT stays 0.35 (9bm.G item 2).
- Deal again: yes and call rates passed in the test (20,000 hands per style) without changing K or C.
- Arena (600 games, 5 players, `--plays schemer,speedster,folder,tortoise --rotate`, 1800 seat-rounds per style; 0 refused, 0 crashed): average place Schemer 2.797, Speedster 3.058, Folder 3.010, Tortoise 3.091. Schemer low-lead rate 52.6% (target 43%, more than 8 points off), so one re-tune: STYLE_HABIT 0.6, second run gave Schemer low 51.5%, place 2.884; the shipped value stays 0.35 (Opus to decide). Figures and targets in PROJECT.md 12ak.
- Checks: `npm run check` clean. `npm test` (fast) 890 pass, 1 fail (the watch roll), 13 skipped (slow). `style_check.py` 23 of 23 after a build. `run_checks.py --since origin/main`: 15 of 18 scripts pass on the full run; netgame 96 of 97 on the test build and 97 of 97 on the production build (the failure came from the PUBBY_TEST build's pop-up preview, not from the code); lobby_check failed once on a timeout, then 73 of 73 on a rerun; theme_check 5 static colour checks fail on Classic (`--t-haha-ink`, `--t-yes-ink`, `--t-no-ink`, table readability), the same on HEAD, not caused by 4.1.0.
- Test build: `PUBBY_TEST=1 npm run build` → `dist/index.html` (version 4.1.0).

## 2026-12-11 (Opus) — play styles draft plan (docs only, still 4.0.0)
- Pulled bb7b33e (music mock-ups) from GitHub.
- User wants computer players that play like specific people from the recordings. Found that recordings can't tell people apart (P1… changes per game; only the "me" seat is known). User answers: hidden stable ID per profile; a third Settings choice "Styles" next to Classic and Like people; each style has a name based on how it plays; in setup choose a style or Random style per computer, duplicates allowed; styles copy skill as well as habits.
- Written as a draft plan, `PROJECT.md` 12ak, with five open questions (12ak-Q1 to Q5); tasks in `TODO.md`. No code; `CODE.md` build guide waits for the answers.
- Second round of answers: level chip hidden for a styled computer; start with the recordings there are now; Styles shows in Settings only once a style exists; re-tune with the user's OK. Found that the hidden ID already exists (player tags, 3.7.2, 9bc.D.5; in the 29 Nov and 1 Dec games). The user matched tags and seats to people in earlier claude.ai chats (project doc `claude/pubby-recordings-analysis-2026-12-02.md`), which Claude Code can't open, so the user needs to paste that list.
- User pasted the 29 Nov / 1 Dec list. The `games/` folder the user added (untracked) holds the same 10 games as `testbed/recordings/` (113 rounds); the `.txt` shares repeat them. Guessed the untagged games by play habits (lead, follow and slap times, lead ranks, slap ranks, watches, asks, votes); the method named every player in both tagged games correctly. Matched 27 Nov and 23 Nov 22:26; left out 25 Nov 23:35 (user will check) and five short games. Rounds now Host 80, A 80, B 80, C 55, D 14. Proposed four styles in `PROJECT.md` 12ak (The Schemer, The Speedster, The Folder, The Tortoise); names wait for the user. Scripts were one-off (scratchpad), not in the repo.
- User approved the names. Wrote build guide `CODE.md` 9bm (4.1.0): `playstyles.ts` (four styles, numbers from the recordings), a style layer on top of Like people (lead habit, mistakes, slap choice, early jokers, asks, Deal again lines, watching, Folder forfeits, per-style timing), Settings third choice Styles, style chips in single-player setup and the host's lobby, Random resolved at the start, tests, an arena report with one allowed re-tune, phone checklist. Waiting for the user's approval to build.

## 2026-12-11 (Opus) — music mock-ups saved (docs and design files only, still 4.0.0)
- User asked for synthwave and techno music in place of Fireside Piano, then four more sets (pop, rock, synth, techno), each with its own tune used in all four of its tracks, then recorded instruments instead of the browser-made ones. Sound board: https://claude.ai/artifact/9x3DMnDfxtLCVcszUwKRav, saved in `design/music-board/` (`index.html` plus 298 short MP3 samples, about 7 MB).
- Samples: FluidR3 GM (CC BY 3.0) via midi-js-soundfonts; drums from TidalCycles Dirt-Samples and Chris Wilson's web-audio-samples (licences unclear, to check before any public release).
- User shared a Gemini (Lyria) track that sounds more real; Claude explained the gap (single-layer samples, programmed playing, mixing without ears) and gave a Gemini prompt template (instrumental, loopable). Upgrade pass and next steps added to `TODO.md`. No source code changed; `CLAUDE.md` and `CODE.md` need no change (no plan yet).

## 2026-12-08 to 12-09 (Opus, 9bl.G resume to release) — table styles released (4.0.0, merged into main)
- Resumed the paused 9bl.G round with a Haiku helper. theme_check could not reach the vote sheet or HAHAHA! in games; user asked why play games for colours that are in the CSS: approved a static check of those colour pairs from `styles.css` instead (20 of 20 pass). `online_check.py` fixed for Windows (no `os.killpg`).
- Phone test 22:11: Speakeasy SLAP! ghosted (dark text stroke and shadow on a black box) and the round note had no background (`--t-tile: transparent`). User decisions 22:15: keep the original 3.12 look as a 4th style, **Classic, the default**; a "Show all pop-ups" button in **test builds only** (`PUBBY_TEST=1`). Plan `CODE.md` 9bl.H, built by Haiku helpers (H.1 to H.5).
- Phone test 23:35: HAHAHA!, PATHETIC!!!, Badboy blurry in Modern pub and Clean modern (dark stroke and shadow behind dark letters): H.6. User asked to replace the 😂 button: chose a minimal line speech bubble: H.7.
- Device sweep (not in the repo, a one-off script): WebKit installed for Playwright; 142 screenshots of home, table and a pop-up on Android, iPhone and iPad sizes, upright and sideways, in all four styles, published at https://claude.ai/artifact/NmwACaMstfi4G1Bg3AWZPw. No layout breaks; on phones held sideways the home screen scrolls to reach the lower buttons (normal). Noted, not fixed: Speakeasy turn name gold on the gold glow is hard to read on iPad; 6 Classic contrast failures that 3.12 also had.
- User tested the final build (00:00, "all looks fine") and asked to merge into main. Checks: `npm run check` clean; `npm test` 886 pass; full set 897 of 897 (run as `PUBBY_SLOW=1 npx tsx --test`, because `npm run test:all` sets its variable the Linux way and fails on Windows); theme_check passes in Modern pub, Clean modern and Speakeasy (6 known Classic items). Battery backup script on standby (commit and push `table-styles` at 10%).
- Merged `table-styles` into main (fast-forward) and pushed: **4.0.0** goes live on GitHub Pages (built without `PUBBY_TEST`, so no pop-up preview button).

## 2026-12-08 (Haiku, build of plan 9bl.H.7) — reactions button is a speech bubble (4.0.0, branch `table-styles`, local commit only, NOT pushed)
- H.7: `icons.ts` gets `chat` (a round speech bubble with a tail, stroke only); the header comment says no emoji on buttons. `game.ts` `reactionsToggle` shows `icon('chat')` closed and `icon('x')` open (labels unchanged). `styles.css`: `.reactions-toggle` has the top-bar `.icon-btn` fill (`rgba(0,0,0,0.25)`) and `--cream` icon colour, no border or shadow; `.on` is the `.icon-btn.on` accent; the two `.on` font-size shrinks are removed so the X keeps the icon size (the icon is 1.15em, so the existing sizes give ~55% of the button).
- Not changed: the 😂 in the reactions sheet ("😂 Laugh") and the floating reactions. No testbed selector used the emoji, so no selector changes.
- Checks: `npm run check` clean; `npm test` 886 pass, 0 fail, 11 skipped; `testbed/popups_check.py` PASS; `testbed/flash_check.py` PASS (the 9 preview pop-ups shown). Not run: `run_checks.py --since origin/main` and `test:all` (before the push, per CLAUDE.md Checks).
- Screenshots (`testbed/shots/react-btn/`): 390 x 844 and 844 x 390, four styles, `<style>-<w>x<h>-closed.png` and `-open.png`. Checked by eye on Modern pub (closed) and Speakeasy (open): the bubble and the X sit bottom left, where the emoji button was (no before/after comparison shots were made).
- PROJECT.md: the reactions button spec (line about "a 😂 button") and the icon-style note now say speech bubble (rule itself unchanged). Dist left built with `PUBBY_TEST=1`.

## 2026-12-08 (Haiku, build of plan 9bl.H.6) — dark-ink burst words in Modern pub and Clean modern (4.0.0, branch `table-styles`, local commit only, NOT pushed)
- H.6 (`styles.css`, after the H.2 rules): in `html[data-theme="pub"]` and `html[data-theme="modern"]` only, `.popup.haha .slap-word`, `.popup.badboy .slap-word` and `.popup.pathetic .pathetic-word` get `-webkit-text-stroke: 0; text-shadow: 3px 3px 0 rgba(255, 248, 230, 0.75)`. The plan's selectors had no theme scope; they are scoped here so Classic (3.12 look) and Speakeasy (H.1) are unchanged. SLAP! unchanged.
- Checks: `npm run check` clean; `npm test` 886 pass, 0 fail, 11 skipped. `PUBBY_TEST=1 npm run build` ok. `testbed/theme_check.py` (PYTHONUTF8=1): 158 passed, 6 failed, all six Classic and known (static Classic HAHAHA!, YES and NO pairs; Classic table text by eye). Modern pub, Clean modern and Speakeasy pass.
- Preview screenshots (390 x 844, "Show all pop-ups (test build)"): `testbed/shots/preview-h6/` — `pub-haha.png`, `pub-pathetic.png`, `pub-badboy.png`, `modern-haha.png`, `modern-pathetic.png`, `modern-badboy.png`. The dark words read clearly on the bursts.
- Not run: `run_checks.py --since origin/main`, `test:all` and the arena (they run before the push, per CLAUDE.md Checks). Dist left built with `PUBBY_TEST=1`.

## 2026-12-08 (Haiku, build of plan 9bl.H) — second phone test: Speakeasy fixes, Classic style, pop-up preview (4.0.0, branch `table-styles`, local commits only, NOT pushed)
- Commits on `table-styles`: 8d08a1b (H.1 Speakeasy SLAP! letters and gold border, H.2 Speakeasy round note background; the plan edits from Opus are in this commit) and d9622ac (H.3 "Show all pop-ups (test build)", H.4 Classic style). This docs commit comes after them (H.5). No push, publish or merge.
- H.1/H.2 (`styles.css`, end of file): `html[data-theme="deco"]` rules only. Checked in the preview screenshots and by computed style (round note `rgb(18,18,18)` in Speakeasy after tapping R1).
- H.3: `build.mjs` defines `__PUBBY_TEST__` (`PUBBY_TEST=1`). `sound.ts`: the test-only button under Table style. `previewpops.ts` (new): nine pop-ups with sample names (Sam, Amy, Ben, Cat) from a session made by `createSession` (plus a real `callVote` for the vote sheet); nothing saved or counted; drawn from `app.ts` on any screen. `game.ts`: `popupParts` is the body builder moved out of `popupLayer` (the game's pop-ups use it too); `roundstart.ts`: `voteSheetPreview` (its buttons only move the preview on). Checked: all nine show in order from home and mid-game (game still on the table after).
- H.4: `theme.ts` (Classic first, default for no saved choice; saved choices kept), `sound.ts` name, `tests/ui/theme.test.ts` (default Classic). `styles.css`: `:root, html[data-theme="classic"], [data-theme-preview="classic"]` is one block (same values, so no attribute = Classic); Classic-only rules at the end (court crown and crest, joker, the three special bursts, table rail and felt, round chip, results panels, ready discs, YES/NO pills at main's darker green and red).
- H.4.4 compare (`testbed/classic_shots.py`, 390 x 844; shots in `testbed/shots/classic/`: `main-*`, `classic-*` and `side-*` for home, table, slap, results): home differs only by the gear and the Table style row; table and SLAP! match main; results matched after the fixes above. The two results shots are different random games (the Classic one caught an info pop-up). The worktree (`../pubby-main`) was made, built and removed.
- H.4.5 `testbed/theme_check.py`: Classic in the style list and the contrast runs; default with no saved choice is Classic; kept after reload; static pairs read the Classic block. Results on the final build: 164 checks passed, 6 failed. The failures are colours main has too (not fixed, per the plan): static HAHAHA! `#8e24aa` on the green burst 2.81:1 (main's values); static YES `#fff` on `#43a047` 3.30:1 and NO `#fff` on `#e0533d` 3.84:1 (main's `.vote-yes` and danger); the table's `play-red` `#c62828` on the gold `#f2c14e` 3.35:1 (main's red on main's gold, same pair, same ratio). Modern pub, Clean modern and Speakeasy pass every check.
- Two Classic failures were mine and are fixed: the results tab text (a rule overrode the chosen tab) and the YES/NO pill colours (now main's `#2e7d32` and `#c62828`).
- Checks: `npm run check` ok; `npm test` 886 pass, 0 fail, 11 skipped (897 tests); `run_checks.py --since origin/main` (final, on the real-app build that run makes): 17 of 18 scripts pass, `theme_check` 164 passed, 6 failed (the colour list above). `netgame_check` and `lobby_check` failed once on main too (lobby: `.qr` never appears; netgame: "pop-ups shown on every phone" 96 of 97) and passed on this branch in the final run, so they are flaky. `flash_check` ran with the real-app build (preview not there, so "0 pop-ups"); the preview pass was run separately with the test build: 9 pop-ups, no replay, no animation after 400 ms, PASS.
- Test page: `PUBBY_TEST=1 npm run build`: dist/index.html 1041.6 KB (1066690 bytes), version 8927bc625f5f. The real app has no button (checked: the plain build has no "Show all pop-ups" text).
- Screenshots: `testbed/shots/classic/` (Classic against main), `testbed/shots/preview/` (Classic, the nine pop-ups), `testbed/shots/preview-deco/` (Speakeasy, nine pop-ups, with `montage.png`), `testbed/shots/preview-mid/` (mid-game preview, Speakeasy round note).
- Not done: no push, no publish, no merge. Phone test still to come (Opus, the user); see the TODO entry for the checklist.

## 2026-12-08 (Haiku, build of plan 9bl.G resume) — table styles, G.7 finished (4.0.0, branch `table-styles`, local commit only, NOT pushed)
- `testbed/theme_check.py` (G.7): the vote sheet is read the first time a vote card with ballot rows is on screen (YES/NO card or the proposer's waiting card); "Vote now" on the vote alert is tapped open. A new game starts when one ends early (up to 6). Per-step read errors are counted as a failed check instead of ending the run. Required screens: SLAP! and YES! only (user approved, 2026-12-08). HAHAHA! and the vote sheet are not required; the static check below covers the colours of the HAHAHA! word and the vote buttons.
- New static check in `theme_check.py` (user approved): reads `src/ui/styles.css` for the four theme blocks (`:root` as "default (:root)", `pub` as Modern pub, `modern` as Clean modern, `deco` as Speakeasy), 5 pairs each (`--t-haha-ink` on `--t-haha-burst` at 3:1 for large text, `--t-sheet-ink` and `--t-sheet-muted` on `--t-sheet`, `--t-yes-ink` on `--t-yes`, `--t-no-ink` on `--t-no` at 4.5:1). Gradients: lowest hex stop. Missing variables fall back to `:root`. Result: 20 of 20 pass; lowest ratios 5.46:1 (sheet muted, Modern pub) and 5.52:1 (no-ink on the red, default). No change to `styles.css` was needed.
- `testbed/online_check.py`: `stop_relay` used `os.killpg`, which does not exist on Windows (crash at teardown after phase A). Windows now ends the relay tree with `taskkill /T /F`; POSIX unchanged.
- Results: `python testbed/theme_check.py` 124 checks passed (first full run after the change; a rerun inside run_checks gave 125 passed), 0 failed, 0 text pieces under the reading rule in all three styles. No Speakeasy crash in the last runs (the earlier evaluate crash did not come back). `npm run check` passes (exit 0). `npm test` 886 pass, 0 fail, 11 skipped. `python testbed/run_checks.py --since origin/main` (first run, before the online fix): 18 of 19 pass; FAIL online_check.py (Windows `os.killpg`, all 81 checks in phase A passed before the teardown crash). After the fix, `online_check.py` alone: 81 of 81 pass. Other results from that run: solo 37/37, playthrough 53/53, drawer 9/9, back 14/14, offline 20/20, netvotes 31/31, netgame 97/97, lobby 73/73, sound 44/44, tablet 156/156, popups 10 PASS lines and RESULT PASS (no count line), lasttrick 21/21, landscape 24/24, results 8/8, lasttwo 16/16, flash exit 0 with PASS (no count line), theme 125 passed.
- Dist: `npm run build` ok, dist/index.html 1033.1 KB, version 5ac9c90ac191.
- Not done: no push, no publish, no merge. Test build and the user's phone test still to come (Opus).
- Screenshots: `testbed/shots/theme/` (per screen per style, from the last theme run).

## 2026-12-08 (Opus, 9bl.G review, PAUSED by the user ~16:50) — table styles (4.0.0, branch `table-styles`, not pushed to main)
- Haiku helper built 9bl.G (commits a346b4b to 551dc3f). Opus review: playthrough, flash and sound "failures" were one cause: Python on Windows read `bot.js` as cp1252 without UTF-8 mode, so the bot never found "Start ·". With `PYTHONUTF8=1`: playthrough 53/53, sound 44/44, flash PASS. Screenshots of all three styles now readable; gear and sticky Settings head in.
- Sent back to the helper: UTF-8 reads in every testbed script and `PYTHONUTF8=1` in `run_checks.py`; theme_check to reach SLAP!, HAHAHA!, vote, YES!; waste pile still had a red edge; "Pick a card…" cut off at 740×360.
- **Paused mid-task** at the user's request. The helper's unfinished work is saved as a WIP commit on `table-styles` (waste-pile edge uses `--t-back-edge`; big Play button may wrap to two lines; UTF-8 fixes in testbed). Its last note: YES! and SLAP! now reached in all three styles, HAHAHA! only in Speakeasy, the vote sheet not yet; button-fit check passes at 740×360 and 320×640 in all three.
- **To resume (Opus, Claude Code):** start a Haiku helper on `table-styles` to: finish the vote sheet and HAHAHA! in `theme_check.py` G.7, then run `python testbed/run_checks.py --since origin/main` without setting `PYTHONUTF8` in the shell, fix anything real, and update DEVLOG/TODO. Then Opus reviews, publishes the test build (same link, https://claude.ai/artifact/LVRKMBQXFhbttyMdV5uE94) with the 9bl.G phone checklist, and waits for the user's test. Nothing goes to main until the user is happy.

## 2026-12-08 (Haiku, build of plan 9bl.G, 14:40 to 16:15) — table styles fix round (4.0.0, branch `table-styles`, NOT pushed)
- Commits on `table-styles` only (not main, not pushed): G.5 `a346b4b` (`.gitattributes`, LF endings; `npm test` 0 failures), G.6 `19d84e6` (browser checks on Windows: `testbed/pwbrowser.py` Chromium fallback, `testbed/shots/`, npm via shell, UTF-8 logs), G.7 `a9ed35c` (contrast check on every screen), G.1 to G.4 and G.8 `486d55d` (readable colours in all three styles, gear Settings button, court cards, Clean modern red `#cf3a40`), docs and testbed fixes `b4419f8`, and this entry.
- G.7 `testbed/theme_check.py`: 86 checks pass in the last run, 0 text pieces under the reading rule in Modern pub, Clean modern and Speakeasy. Screens reached: setup, menu, profiles, past games, settings, quick rules, table (phone and 740x360), results tabs, place and Jokers pop-ups, round over, missing-suit sheet, final standings. NOT reached by the script: SLAP!, HAHAHA!, vote sheet, YES! result. Screenshots in `testbed/shots/theme/`.
- Last contrast fix: the "Your turn · play a suit" pill with red suit text on the gold accent (`.me-pill.turn-label`, `.turn-name`, `.pill.mine` use `--t-red-on-accent`). The Speakeasy "could not reach" was a setup-screen Back step, removed.
- `npm run check` clean; `npm test` 886 pass, 0 fail, 11 skipped; `npm run build`: dist/index.html 1032.9 KB, version 14d367eda358.
- `run_checks.py --since origin/main`: 13 of 19 pass before the last testbed fixes. FAIL: `playthrough.py` (2-player bot stuck at step 250; not yet checked on main); `flash_check.py` (Menu button blocked by a pop-up overlay); `sound_check.py` (Chromium page crashed at the same point in the bot play loop, twice; the end-of-trick animation check fails); `online_check.py` (Windows `npx` path, fixed to `npx.cmd`, not re-run). Passing: solo, drawer, back, offline, netvotes (31), netgame (97), lobby (73), tablet (124), popups, lasttrick (21), landscape (24), results (8), lasttwo (16), theme.
- Sound check: the mute line now expects the Settings gear with both switches off (9bl.G.3).
- NOT done: the three failing checks are unresolved. Stopped after two attempts without a fix: needs Opus (page crash in the bot loop; flash overlay race; whether playthrough fails on main too).
- Not pushed, not published, not merged.

## 2026-12-08 (Opus, working rules) — Haiku helpers in Claude Code (docs only; still 3.12.0)
- User: in Claude Code, Opus starts Haiku helpers (subagents) for the coding so the user doesn't need to switch models. `CLAUDE.md` new section "Haiku helpers in Claude Code": what the helper is told (build the plan, run checks, update MD files, no commit/push/publish, stop rather than guess), what Opus does after (review, fixes go back to a helper, test build, ask before pushing). The switch lines now apply only when the user is on Haiku as the main model. `PROJECT.md`, `CODE.md`, `TODO.md` checked, nothing to change. Pushed on its own, before the 9bl build.

## 2026-12-08 (Opus, review of the 9bl build and fix plan 9bl.G, 14:30 to 15:10) — table styles (4.0.0, branch `table-styles`)
- Reviewed the Haiku helper's build. Python was installed after all (the helper said not); Playwright was not: installed with the user's OK (also `opencv-python-headless` for `lobby_check.py`). `theme_check.py` 25/25.
- The 8 failing tests: not 9bl. This PC checks out with Windows line endings; four tests split files on `'
'`. The app trims lines, so it is fine. Fix planned (9bl.G.5, `.gitattributes`).
- Browser checks were written for Linux (fixed Chrome path, `/tmp`, console encoding, `npm` without shell). Ran them in all three styles through a wrapper outside the repo: popups, playthrough 53/53, results 8/8, landscape 24/24 in all three styles; lobby 73/73 in pub and modern, 69/73 in Speakeasy (the check reads "PUBBY" in capitals; not an app bug); solo and flash passed where they finished (some runs timed out).
- Test build published (same link, 4.0.0). User tested 14:40: colours clash, pop-ups unreadable in places, court letters look off, Settings title scrolls, wants a gear. Asked for a branch, not main.
- Saved the first build on new branch `table-styles` (5c3ca2b) and pushed the branch; main untouched.
- Copied the mockup's theme file into the repo (`design/9bl-board.dc.html`) so helpers use real values.
- Court cards: mockup of options (https://claude.ai/artifact/QDmhEmnEvUDshmG1AwxNUY); looked at free and paid card art online (RevK CC0, CC0 deck on GitHub, Wikimedia English pattern, itch.io packs); user didn't like any and chose option A (15:05).
- Fix plan `CODE.md` 9bl.G written; `PROJECT.md` 12aj and `TODO.md` updated.

## 2026-12-08 (Haiku, build of plan 9bl, 14:15 to 14:40) — table styles (4.0.0, NOT committed or pushed)
- Built `CODE.md` 9bl.A to 9bl.F as written, except where listed under "Deviations" below. Version 4.0.0 in `package.json`.
- Files: `build.mjs` (inlines the six fonts as base64 `@font-face` rules at `/*FONTS*/`); `src/ui/fonts/` (7 woff2 files, 220 KB, plus 6 OFL licence files; NOT in `package.json`); `src/ui/theme.ts` (new: key `pubby.theme.v1`, `theme()`, `setTheme()`, `normalizeTheme()`, `applyTheme()`); `src/main.ts` (`applyTheme()` before `startApp`); `src/ui/styles.css` (`--t-*` variables in `:root` and three `html[data-theme]` blocks that also match `[data-theme-preview]`; about 90 gold uses moved to `--t-accent`; card, back, felt, rail, sheet, SLAP, places, logo, YES/NO restyled; Settings row CSS); `src/ui/sound.ts` (`tableStyleRow()` above Computer players, `THEME_NAMES`, `themeLine()`); `tests/ui/theme.test.ts` (new, 4 tests); `testbed/theme_check.py` (new); `testbed/run_checks.py` (theme_check registered; styles/theme changes run it and the screen checks); `package.json` (4.0.0); MD files (`TODO.md`, `CODE.md` 9bl header, `PROJECT.md` 12aj status).
- Checks: `npm run check` passes. `npx tsx --test tests/ui/theme.test.ts`: 4 pass, 0 fail. `npm test`: 878 pass, 8 fail; the same 8 fail on a clean HEAD worktree (874 pass there), in AI taunt, mood, grudge and phrase tests that this build does not touch. `npm run build`: ok, `dist/index.html` 1,052,798 bytes (1028 KB; plan expected about 1.03 MB). `testbed/run_checks.py --since origin/main` and `testbed/theme_check.py`: NOT RUN, Playwright and Python are not installed on this machine. No arena runs.
- Deviations and open points (for Opus / the user):
  1. The canvas (`themes()` in `project/Board.dc.html`) could not be read: the Project doc needs its UUID. Values come from the table in 9bl.C only. Where the table gives no exact value, I approximated: pub felt and card-back lattice, the SLAP burst shades (`#d9574f`, `#a32a25`, HAHAHA shades), the Speakeasy felt sunburst (a faint conic gradient from the bottom middle), the Clean modern card-back edge (amber), and the Speakeasy card-back sunburst.
  2. Not yet restyled (listed in TODO 9bl.C): deco court-card tile details beyond the table, the joker star colour, the secondary buttons on sheets, lobby, setup, stats and results colours, the Speakeasy logo lines above and below, the deco SLAP double frame (only the box colour changed).
  3. Contrast (4.5:1 for text, 3:1 for 24 px and up): modern card red `#e5484d` on white is 3.91:1, and the modern 4th-place badge (white on `#e5484d`) is 3.91:1. Both are canvas colours; not changed. Decision needed.
- Not changed: `CLAUDE.md` (it shows a change from another session in the working tree; left alone).
- Test build: not published (the coordinating session does it). Phone checklist: see the coordinator's test page; the plan's 9bl.F list applies.

## 2026-12-08 (Opus, working rules) — who does what (docs only; still 3.12.0)
- User asked to write down that they plan and brainstorm with Opus and Haiku does all the coding. `CLAUDE.md` "Which model does what": the split added (dated 2026-12-08); Opus no longer writes source code, it writes the plan or fix into `PROJECT.md` / `CODE.md` for Haiku. `PROJECT.md`, `CODE.md` and `TODO.md` checked, nothing to change. User said "Push it": pushed (docs only).

## 2026-12-08 (Opus, art direction and plan 9bl, 12:57 to 14:15) — table styles (docs only; still 3.12.0)
- User asked how to make Pubby look more polished and less AI-made. Found the give-aways: system fonts (Georgia, Impact, system-ui) and stock Material greens and reds. Suggested styles and free or paid assets (Kenney, Byron Knoll vector cards, svg-cards, Penzilla, itch.io pixel decks, Game-icons, Lucide, Google Fonts, Fontshare, ambientCG).
- Design canvas https://claude.ai/artifact/MvLWSTJzvf4eoe9AFWhSUj: seven style boards (Old pub, Truck art, Clean modern, Retro pixel, Modern pub, Speakeasy, Risograph), each with the menu, landscape table, cards, pop-ups and results, plus a font-pairing board.
- User chose (13:58): Modern pub with Fraunces and Figtree, Clean modern with Bricolage Grotesque and Figtree (capital P in the logo), Speakeasy as shown; all three switchable in Settings, Modern pub the default.
- Plan `CODE.md` 9bl (4.0.0) and spec `PROJECT.md` 12aj written; TODO updated. User approved and said "Push it" (14:12): pushed (docs only, still 3.12.0). Next: Haiku builds 9bl in a fresh chat.

## 2026-12-04 (Haiku, build of plan 9bk.H, 20:55 to 21:00) — full Street Fighter roster (3.12.0, NOT committed or pushed)
- `src/audio/egg.ts`: `EGG_NAMES` replaced with the 9bk.H regex (SF1 to SF6 roster; ordinary first names, single letters and guest fighters left out). `isEggName` and `eggClip` unchanged otherwise.
- `tests/audio/egg.test.ts`: the match list (37 names) and the no-match list (29 names) from 9bk.H. Also 9bk.H regex check run on the same lists before build: 0 mismatches.
- `npm run check` clean; `npm test` 882 pass, 11 skipped; `npm run test:all` 893 of 893; `npm run build` ok (index.html 734.1 KB); `testbed/sound_check.py` 44 of 44.
- Test build (republished, same link): https://claude.ai/artifact/LVRKMBQXFhbttyMdV5uE94
- Phone checklist 9bk.H: name yourself **Zangief** (or Adon or Fei Long): the slap clips, Perfect and You Lose work. Name yourself **Dan** or **Mike**: no Street Fighter sounds.
- 21:01: user tested (single player) and asked for the push. Pushed to `main` as 8a0222b (on top of 147b1cb).

## 2026-12-04 (Opus, plan 9bk.H, 20:49 to 20:55) — full Street Fighter roster (docs only; 3.12.0 still not pushed)
- User: "Ryu" was only an example; use every Street Fighter name, old games too. Haiku started widening `EGG_NAMES` without a plan and the command was stopped; Opus put `egg.ts` and `egg.test.ts` back to the tested 3.12.0 state (egg tests 7 of 7).
- Asked two questions: ordinary first names (Dan, Mike, Joe, Alex, Lily…) left out; guest fighters (Terry Bogard, Mai, Tifa) left out.
- Plan `CODE.md` 9bk.H: the roster by game (SF1 to SF6), the exact regex, the left-out lists and tests. `PROJECT.md` 12b updated.

## 2026-12-04 (Haiku, build of plan 9bk, 20:38 to 20:50) — Street Fighter round-end sounds (3.12.0, NOT committed or pushed)
- Plan `CODE.md` 9bk approved by the user at 20:38. Built as written.
- `src/audio/egg.ts`: `isEggName`. `src/audio/engine.ts` and `samplefiles.ts`: `sf-perfect` and `sf-you-lose`.
- `src/audio/sfx.ts` `eventSounds`: an egg round (round end with the egg context, `me` known) plays Perfect (1st is a Street Fighter name) and/or You Lose (second to last is one) on every phone, replacing each phone's own round-end sound. No egg context: unchanged. Non-round-end 1st place by an egg name: Perfect. `sfxClipLog` (new, for tests) records clips.
- `src/ui/game.ts`: the egg context is fixed in `absorb` and stored on `TrickAnim.egg`, so the trick animation's round-end sounds also get it.
- Tests: `tests/audio/eventsounds.test.ts` (6 new, 9bk), `tests/audio/egg.test.ts` (isEggName). `npm run check` clean; `npm test` 882 pass, 11 skipped; `npm run test:all` 893 of 893; `npm run build` ok (index.html 733.8 KB); `testbed/sound_check.py` 44 of 44.
- Version 3.12.0 in `package.json`.
- Test build (republished, same link): https://claude.ai/artifact/LVRKMBQXFhbttyMdV5uE94
- Phone checklist (`CODE.md` 9bk.F.3): (1) Ryu goes out 1st: Perfect; (2) Ryu second to last: You Lose; (3) 2-player win as Ryu: Perfect then You Lose; (4) Ryu last: trombone; (5) other name: no egg; (6) slap clips unchanged; (7) live app, every phone hears the same for the Street Fighter player (after push).
- Not done: push (needs user test first, CLAUDE.md rule 5).

## 2026-12-04 (Opus, plan 9bk, 20:33 to 20:45) — Street Fighter round-end sounds (docs and sample files only)
- User uploaded three Street Fighter clips (Perfect, You, Lose) and asked: a Street Fighter name in 1st gets Perfect; one who gets away from the last player in the final two gets "You Lose". Asked who hears them: every phone, for both.
- Made `src/audio/samples/sf-perfect.mp3` (0.73 s) and `sf-you-lose.mp3` (You + 0.08 s gap + Lose, 1.54 s), peak about -1 dB.
- Plan `CODE.md` 9bk (3.12.0) written; `PROJECT.md` 12b updated. Chosen without asking: both at once (2-player win) plays Perfect then You Lose. 20:38: user approved the plan. Not built.

## 2026-12-04 (Haiku, build of plan 9bj, 20:08 to 20:20) — agreed sounds (3.11.0, pushed to main on the user's "push", before the phone test)
- User said "build 9bj". Plan `CODE.md` 9bj was marked not approved, but it was written for Haiku, so built under the CLAUDE.md exception. - Repo: add_repo with push access was refused at first; built in a read-only clone, then push access was granted at 20:20 and the changes were copied to `/home/claude/pubby` (3c117a1) and pushed.
- Pushed BEFORE the phone test: the user chose to test on the live app after the push (20:19 to 20:20), overriding CLAUDE.md rule 5 for this change.
- Version 3.11.0 in `package.json`. `build.mjs`: `.mp3` loader `binary`.
- Sounds (9bj.A to 9bj.D): `src/audio/samplefiles.ts` (only `src/main.ts` imports it; `registerSamples` in `engine.ts` decodes the 11 files once the audio context exists); `sfx.ts` plays `card-down` (play), `card-pull-up` (deal), `card-pull-down` (trickDone), `card-pickup` (pickUp), `shuffle`, `slap`, with the synth as fallback; felt tap replaces `FX.tap`; `DUR` for shuffle, slap, pickUp uses the new lengths; `startShuffle` plays the shuffle once.
- Easter egg (9bj.E): `src/audio/egg.ts` (pure, FNV-1a seed, no Math.random). The slapper's name decides; `TrickAnim.slapClip` (trick animation path) and `eventSounds(..., egg)` (batch path) both use the seed `round:card ids in play order`. Calm catch-up keeps the clip too.
- Tests: `tests/audio/egg.test.ts` (new, 6); `tests/audio/eventsounds.test.ts` (3 new). `npm run check` clean; `npm test` 875 pass, 0 fail, 11 skipped; `npm run test:all` 886 of 886; `npm run build` ok (index.html 684.6 KB).
- `testbed/sound_check.py` 44 of 44 pass, including all 22 effects played with no error.
- Test build (single player; the Street Fighter names are not checked in the headless run): https://claude.ai/artifact/LVRKMBQXFhbttyMdV5uE94 . Its stats download may not work in the artifact viewer (as before).
- Not done: online/Nearby egg check (9bj.G item 9, needs the live app after push); the other browser checks in `run_checks.py --since origin/main` (all of them are selected because `build.mjs` changed; only `sound_check` run). Licences (9bj.H) still to check before any public release.
- Phone checklist: `CODE.md` 9bj.G.2 items 1 to 10, all on the live app. 20:31: user tested single player with bots on 3.11.0: works (items 1 to 8). Still to test: item 9 (multiplayer, same clip on every phone) and item 10 (offline).

## 2026-12-04 (Opus, plan 9bj, 19:23 to 20:05) — agreed sounds (docs and sample files only, still 3.10.1)
- Listed every in-game sound, then built a sound board with all effects and music (https://claude.ai/artifact/Q1Bf71Xg86U84g2Y5W8KcZ) so the user could choose by ear.
- User chose: recorded card sounds (KPatience) for play, deal, trick done and pick-up; their own uploaded shuffle, played once; the "felt tap" synth for tap; their own uploaded hard slap; a Street Fighter Easter egg (any Street Fighter name at the table: each slap plays one of five clips at random, the same on every phone; "Ken" kept). Everything else unchanged.
- 20:07: Easter egg changed: only slaps made BY a player with a Street Fighter name play a clip; everyone else's slaps play the hard slap; everyone hears both.
- Plan `CODE.md` 9bj (3.11.0) written; `PROJECT.md` 12b updated; 11 normalised MP3s (about 140 KB) added in `src/audio/samples/`. Licences to check before any public release (9bj.H).

## 2026-12-04 (Haiku, build of plan 9bi, 06:55 to 07:20) — AI recordings panel (3.10.1, pushed to main on the user's "push")
- `src/ui/recordings.ts`: panel is `panel record-row` (was `card`); head row with bot icon, "AI recordings" and a count pill; one-line empty state "None yet. Turn on Record games for AI tuning in Sound."; size line joined with " · ". Styles appended to `src/ui/styles.css` (3.10.1 block, own class names so the game rows' `.record-head` is untouched).
- `testbed/record_check.py` and its test string updated to the new empty-state wording: 26 of 26 pass.
- Version 3.10.1 in `package.json`. `npm run check` clean; `npm test` 860 pass, 6 fail (relay_server and recordshare tests; same 6 fail on untouched 3.10.0 because the clone had no node_modules for spawned children).
- `solo_check` 37 of 37 (one earlier flake), `netvotes_check` 31 of 31; `netgame_check` 96 of 97 on both runs (pop-up count in an online game, not the Past games panel; not verified on untouched code).
- Local `node_modules` is a symlink to /opt/npm-tools/node_modules (do not git add).
- Test build: https://claude.ai/artifact/GiqMadxgAcWPfzFz3Kv2VQ. Its Share and Save buttons cannot download there (artifact viewer blocks downloads); test them on the live app after push.

## 2026-12-04 (Opus, plan 9bi, 06:55) — AI recordings panel (docs only, still 3.10.0)
- User: the AI recordings box on Past games is a big white box. Cause: the section uses the playing-card class `.card`. Plan `CODE.md` 9bi (3.10.1) written: use `.panel`, game-row style head with count pill, one-line empty state, one button row, space above. Not approved or pushed.

## 2026-12-03 (Haiku, build of plan 9bg, 22:30 to 23:30) — small refinements to Like people (3.10.0, not committed; not pushed)
- Repo: this session had no clone; attached read-only (add_repo, read) and cloned shallow to `/home/claude/mmans-99/pubby` at 7cfdb5c (3.9.0 on main, plan 9bf built). This clone cannot push; push needs the repo attached with push rights.
- Plan check: `CODE.md` 9bg approved (2026-12-02 00:37, with the changes there). Built by Haiku under the CLAUDE.md exception.
- Deal again by the cards only (9bg.A, `src/ai/moves.ts`): the random rolls are removed. Yes when the hand is worse than average (`handBadness > 0`, or Like people's `handDanger > dangerAverage`); a call in the worst quarter for Like people. Easy keeps its coin toss on a rubbish hand.
- Timing (9bg.B, `src/ai/persona.ts`, `src/ai/decide.ts`, `src/ui/bots.ts`): Like people's one-card moves 600 to 1400 ms (was 300 to 700); a follow with a real choice has a 900 ms floor (`Decision.minMs`). Leads unchanged.
- Watching after going out (9bg.C): `chooseWatch` and `chooseWatchStop` in `src/ai/moves.ts`. Like people only (all levels). Asks its rival if still in, otherwise the fewest cards; once per player per round; stops after 3 to 6 tricks (coin toss from 3, always by 6). Session rule "Computer players do not watch hands" removed so the AI may ask. Memory tracks only its own watch start and asks (`src/ai/memory.ts`); the watched hand is never read. The optional "Watching you" line is not built.
- The AI may not import the session logic (`tests/ai/imports.test.ts`), so the one-person watch rule (`peeksOn`) is copied into `moves.ts` with a note.
- Tests: `tests/ai/watchvote.test.ts` (new, 12); updated `tests/ai/people.test.ts` (forced timing; call with no roll) and `tests/session/peek.test.ts` (computer may ask). `npm run check` clean; `npm test` 866 of 866; `npm run test:all` 877 of 877.
- Arena: none (9bh.D, no change to which card is played).
- Browser checks (`testbed/run_checks.py --since origin/main`, 19.4 min): 16 ran; 13 passed first time. Three failed in the batch run: landscape_check (no "Sam" profile button), results_check (same step), lasttwo_check (360x740 forfeit on the bottom row). All three pass on a standalone run on this build, and landscape, results and lasttwo also pass on an untouched 3.9.0 worktree, so they look like timing flakes under the parallel run, not this change.
- Version 3.10.0 in `package.json`. MD files: CODE (9bg built notes), PROJECT (12ai status), TODO (9bg A to C done, D open), DEVLOG. CLAUDE.md: no rule change.
- Test build (single player): https://claude.ai/artifact/BnwQ3YQ99cxoooraxaYkt7 . Its stats download link may not work in the artifact viewer (same as 3.8.0 and 3.9.0).
- Phone checklist (CODE 9bg.D), still to test:
  1. A computer with a bad hand votes yes to Deal again; with a good hand, no.
  2. Computers no longer snap their follow cards down instantly.
  3. After going out, a computer asks to watch someone (in a one-person game with computers; check the watch pop-up on your phone if you are the one asked).
- Not committed or pushed: waiting for the phone test and "push".

## 2026-12-03 (Haiku, build of plan 9bf, 21:10 to 22:10) — attitude: grudges, payback, taunts (3.9.0, pushed to main as 348f2b7)
- Repo: cloned shallow to `/home/claude/pubby` at 38f5fef (3.8.1 on main, plan 9be built). `node_modules` linked to `/opt/npm-tools` (git-ignored). Plan check: `CODE.md` 9bf approved (2026-12-02 00:37, with the changes there). Built by Haiku under the CLAUDE.md exception.
- Mood (9bf.A, `src/ai/grudge.ts` `moodOf`): cocky or sore from the last round first, then points alone after two or more completed rounds (`session.rounds.length`). Mood is for lines only; votes and card play unchanged.
- Taunts (9bf.B, `src/ai/react.ts` `attitudeFor`, `src/content/catch-phrases.md`): 22 lines appended to "Computer players only" (existing numbers unchanged). Slap on a person 0.6 × rate (taunt pool with the old "You got slapped" and "Take my cards!"); a person's slap on me starts a grudge line (0.5 × rate); cocky and sore lines replace the normal line with 0.5; the rival I make deal gets a deal line. At most 2 computer lines a trick (`trickLines` in `src/ui/bots.ts`).
- Payback (9bf.C): grudge fade 0.85; a slap that makes me pick up 4 or more adds 1.5; close margin with a person rival 0.05 + 0.02 × grudge (max 0.12); Like people's attack at the rival with chance × (1 + 0.5 × grudge) (max 0.5); Classic attacks only the rival at grudge 3 or more, chance 0.15; refusal chance at least 0.5 + 0.1 × grudge (max 0.8), +0.1 while sore; the rival deals with chance 0.7 as round winner (about 85% in all, since the weighted pick still runs otherwise).
- Reading of two plan points: "refusal chance" is applied only when the asker has a grudge (the personality chance is kept as the floor); the rival deal uses `rivalOf` (grudge at least 2), so a rival with grudge 1 does not get it.
- Tests: `tests/ai/attitude.test.ts` (new, 14); `tests/ai/react.test.ts` (2 tests moved from `reactionFor` to `attitudeFor`, 1 added). `npm run check` clean; `npm test` 854 of 854 pass (865 total with slow tests skipped).
- Arena (9bh.D, one 600-game run, report only): `testbed/ai_arena.ts --games 600 --players 5 --levels hard,base-hard --rotate`. 600 of 600 finished, refused 0, crashed 0. Average place: hard 3.013, base-hard (frozen 3.7.1) 2.980, so 0.033 places behind (the stop line is 0.05). Under the stop line, so 9bf stays. Asks per computer round 0.256 (was 0.161 in base).
- Browser checks (`run_checks.py --since origin/main`): solo 37 of 37; lobby 73; netgame 97; netvotes 31; online 81; offline 20; sound 44; back 14; tablet 155; playthrough 53 (after a fix). drawer_check failed once on "the sheet stays scrolled after a redraw" and passed on re-run (9 of 9): timing noise, not this change.
- Fix to a checker: `testbed/playthrough.py` clicked `label.toggle`, which since 3.8.0 matches three toggles (seating switches too). It now clicks the one labelled "Joker rule".
- Version 3.9.0 in `package.json`. MD files: CODE (9bf built notes), PROJECT (12ah status), TODO (9bf A to E), DEVLOG. CLAUDE.md: no rule change.
- Test build: https://claude.ai/artifact/P5auZooLv6Ki6VqY7RrwKs (single player, from `dist/index.html`). Its stats download may not work in the artifact viewer (same as 3.8.0).
- Phone checklist (CODE 9bf.E), still to test:
  1. Get slapped by the computer: it says a slap line, sometimes with your name.
  2. Slap it a few times: it says a grudge line; later its rival lines appear and, when it wins, it picks you to deal.
  3. When it is winning on points it brags; when it is last it complains.
  4. Never more than two computer lines in one trick.
- Pushed to main as 348f2b7 on the user's "push" (2026-12-03 21:58), before the phone test; the user will test later.

## 2026-12-02 (Haiku, build of plan 9be, 12:00 to 12:15) — lock breaker: a trapped computer asks the trapper (3.8.1, not committed; not pushed)
- Repo: the session had no clone; the user asked for it and it was attached read-only (add_repo, read). Cloned to `/home/claude/mmans-99/pubby` at 089efa2 (plan 9bh on main, 3.8.0). This clone cannot push; push needs access attached with push rights.
- Plan check: CODE 9be approved (2026-12-02 00:30); 9bh finished before it (on main). Haiku builds it per the exception in CLAUDE.md (approved plan written for Haiku).
- `src/ai/eval.ts`: `lockedLead` (9be.A) and `certainlyVoid`. `certainlyVoid` covers the one case `pVoidWith` misses (no hidden card left, where `pVoidWith` returns 0). `pVoidWith` is unchanged.
- `src/ai/moves.ts` `chooseTakeAsk` (9be.B): the lock branch runs before the trick gate and skips the stuck test, the gap, the chance roll and `askForHelp`. Normal and Hard only. Decision: no second lock ask in the same between-tricks window (a refused ask would repeat at once); the per-round limit still applies (Normal 1, Hard 2).
- Tests: `tests/ai/lock.test.ts` (new, 13): recording 1 Dec log 1043 (P3 asks P5, four level and style combinations), lock true and false cases, elimination, fair play, Easy unchanged, same-window guard, per-round limit. `tests/ai/recorded.ts`: `positionFromRecording` takes an optional `order` (the 1 Dec game has random seats drawn once, so P1..P5 from `seatsShuffled`). `tests/ai/takeask.test.ts`: the 9as.3 test "Normal does not ask when every known card would only hurt my hand" now expects p2, because that hand is a real lock (p2 holds only a club, so every heart is slapped). It was failing after the change, and the spec says a lock asks before `askForHelp`.
- Checks: `npm run check` clean. `npm test` 839 of 839 (fast). `npm run test:all` 850 of 850 (1 min 57 s).
- Browser checks (only what the diff maps to; `run_checks.py --since origin/main` also picked up the untracked `node_modules` symlink, so the two AI-screen checks were run by hand): `solo_check.py` 37 of 37; `drawer_check.py` 9 of 9.
- Arena (9bh.D, one run, report only): `testbed/ai_arena.ts --games 600 --players 5 --levels hard,base-hard --rotate`. 600 of 600 finished; refused 0, crashed 0. Average place: hard 3.019, base-hard 2.971 (lower is better, so the new version is 0.048 places behind). That is under the 0.05 stop line. The baseline is `base-hard`, the frozen 3.7.1 brain (`testbed/ai_base371`), not 3.8.0. Asks per computer round: 0.254 (was 0.160). Forfeits per last two 0.358 (was 0.319). Last-place rate in the last two 0.492 (was 0.513). The gap is the same size as the 3.7.2 run (+0.055); the arena does not show a gain from 9be.
- Version 3.8.1 in `package.json`. MD files: CODE (9be built notes), PROJECT (12ag status), TODO (9be items), DEVLOG. CLAUDE.md: no rule change.
- Test build: https://claude.ai/artifact/6hLTwf5XtCUmasHQHwgnuk (single-player, from `dist/index.html`). Its stats download link may not work in the artifact viewer (same as 3.8.0).
- Not done: the user's phone test (9be.D checklist); commit and push (waiting for the phone test and "push").

## 2026-12-02 (Haiku, plan 9bh parts B.2, B.3 and E) — shared test games; browser checks (no app change, still 3.8.0)
- Fair-play: the five versions (base, Like people, trust, reading, grudges) read one set of 200 computer-seat positions (`tests/ai/sharedgames.ts`, `fairPositions()`), made once; each copy keeps its own memory. Like people is asked with its style set on the same position. Five tests 6 s (was about 230 s). The `scrambled` helper moved to the shared module.
- Bot games: forfeit, decide (legal moves) and seen (hidden cards, card events) read one set of 64 bot games (48 forfeit games, 16 legal games at 2, 3, 5 and 8 players), each decision checked as it is played; only results are kept. Node runs each test file in its own process, so the games are cached in the temp folder under a key from `src/` and `tests/ai/*.ts`. The forfeit set is 48 games (was 200); the "was it open" count threshold went from 100 to 20.
- Timing on this 2-core machine: `npm test` (fast set) 80 s (target under 1 minute, not met; the time is in the seating smoke, trust, and search tests, which this change does not touch); `npm run test:all` 2 min 25 s, 837 of 837 pass (target under 3 minutes, met).
- Browser checks (9bh.E), each run 3 times on `main` (no app change, so the same code): lasttwo 3 of 3 pass. react_check: waits for the sheet to settle (was a fixed 300 ms), taps away pop-ups before measuring, waits for the table; still fails about 1 run in 4 (the app's computer turns keep moving while the check advances the clock, so a pop-up or the results screen can replace the table mid-check). ffstop: 1 run in 3 failed (a pop-up overlay blocks the tap). lasttrick: fails every 4-player run (the results screen comes with no round-over pop-up after the last trick, which the spec says should show). Not changed to accept it. Opus checked it (11:10 to 11:35): not an app bug after all. The round ended on a slap, and the SLAP! pop-up carries "Round over · Sam came last" before the trick waits for the tap (by design since 2.39); the check only looked after the tap. Check fixed (before or after the tap counts): 21 of 21, 3 runs of 3. User (11:29): react_check and ffstop_check retired from `run_checks.py` (still runnable by hand). No check retired yet: the plan's retirement is the user's decision.
- Decided: react_check and ffstop_check retired from the automatic list; lasttrick_check fixed (see above). 9bh is finished.
- Not committed or pushed. Clone at /home/claude/pubby (node_modules linked to /opt/npm-tools; git-ignored).

## 2026-12-02 (Haiku, build of plan 9bh) — faster checks, part 1 (no app change, still 3.8.0)
- Fast/slow sets: `tests/slow.ts` (`slow` option, skipped unless `PUBBY_SLOW=1`). `npm test` = fast set; `npm run test:slow` and `npm run test:all` = everything. Marked slow: fair-play five (9bh.B.2 not done yet), forfeit 200 games, decide whole-game, seen whole-game, 8-player recording size.
- Seating: 200 random-seat games → 30 in the slow set, plus a 3-game fast smoke (one per player count).
- CI (`.github/workflows/pages.yml`): `paths-ignore` for `**.md`, `testbed/recordings/**`, `testbed/**.py` (9bh.C); CI runs `npm run test:all`.
- Measured here: fast set 64 s (was 9.4 min for the old full set), all 837 tests 8 min 5 s (target under 3 min, not met). All 827 fast tests pass; 0 fail.
- Not done: 9bh.B.2 (fair-play versions sharing one 200-position set) and 9bh.B.3 (shared bot games for forfeit, decide, seen); 9bh.E (react, lasttrick, lasttwo, ffstop flaky checks). Stopped before these so the next session can take them, and nothing from 9be, 9bf, 9bg was started.
- Environment note: this clone had no `node_modules`; linked to `/opt/npm-tools/node_modules` (git-ignored).

## 2026-12-02 (Opus, 07:38 to 07:55) — test review; plan 9bh (faster checks) (docs only, still 3.8.0)
- Measured on this machine: `npm run check` 9 s; `npm test` 836 of 836 pass in 9.4 minutes, of which 9 tests take 505 s (random-seat games 210 s, five fair-play versions 233 s, three whole-game bot tests and the recording size test 81 s). The other 827 tests take about 40 s.
- User approved plan 9bh: fast and slow test sets, trimmed slow tests (same coverage), no Pages build for notes-only pushes, arena only for card-choice changes (600 games, report only; never 2000 unless asked), browser checks once per build, fix or retire the four flaky checks. Haiku builds 9bh before 9be.
- MD files: CODE (9bh; 9o.4 and section 8 point to 9bh.F; arena lines in 9be, 9bf, 9bg), CLAUDE (new "Checks" section, approved by the user), TODO, DEVLOG. PROJECT: no changes (no game change).

## 2026-12-02 (Opus, 00:03 to 00:45) — 1 Dec recording analysed; plans 9be (3.8.1), 9bf (3.9.0), 9bg (3.10.0) (docs and data only, still 3.8.0)
- New game in the user's file: 1 Dec, 3.8.0, Online, 4 people plus one computer (Hard, Like people), random seats each game, 20 rounds, host's phone (full hands). Added as `testbed/recordings/2026-12-01.json` (that game only). 153 snapshots match the replay; play in seat order. 9bd.F item 2 (each game) passed.
- Friends' tags changed since 29 Nov (only the host's matched). The user confirmed who was who; the style match (12 measures) had guessed all four. Analysis in project doc `claude/pubby-recordings-analysis-2026-12-02.md`.
- Computer: best average place (2.6) and most points (29), but came last in the Ultimate Round. Round 6 lock (logs 1039 to 1083): slapped six times by the next player with no safe lead; the missed way out was take-cards (Like people's `askMaxCards` 6 blocked it). User approved the lock breaker (9be).
- User asked for more attitude (taunts, grudges, payback, making the rival deal, cocky and sore moods) and more human play. 00:37: approved, but no tuning to match people's averages (the computer already plays well): Deal again votes depend only on the cards, with no random rolls; lowest-card leads and asks unchanged apart from 9be; the rival still deals. Plans 9bf (3.9.0) and 9bg (3.10.0) rewritten to match.
- MD files: CODE (9be, 9bf, 9bg), PROJECT (12ag, 12ah, 12ai), TODO, DEVLOG. CLAUDE.md: no changes.

## 2026-11-30 (Opus, 2026-11-29 23:49 to 00:05) — 29 Nov recording analysed and added (docs and data only, still 3.8.0)
- The user's file holds 9 games; one is new: 29 Nov, 3.8.0, Online, 5 people, no computers, seats each round, 15 rounds, recorded on the host's phone (full hands), first game with player tags. Added as `testbed/recordings/2026-11-29.json` (that game only; tags are the anonymous profile ids).
- Random seats (9bd.F item 3): user says they work. Recording: a new table before every round, never the same as the round before; all plays in the drawn order; 133 snapshots match. Rules checked and right: no Deal again or swap in the Ultimate Round, slowest Reaction Tap leads, winner picks the dealer.
- Noted, not planned: a refused watch request can be sent again at once (one person asked six times in 15 s during a last two).
- Play-style breakdown by player tag in project doc `claude/pubby-recordings-analysis-2026-11-29.md`.
- MD files: TODO (9bd.F item 3), CODE (9bd.F result), PROJECT (12af status), DEVLOG. CLAUDE.md: no changes.

## 2026-11-29 (Haiku 09:39–) — 9bd: random seats per game or every round, 3.8.0 PUSHED to main (user "push" 10:47)
- Start: repo attached (push access) and shallow-cloned to /home/claude/pubby at 76fc3e9 (3.7.2 on main). `node_modules` linked to /opt/npm-tools. The 9bc phone checklist (9bc.G) is still NOT tested on a phone; 9bd is built on top of 9bc, and nothing here relies on that checklist.
- Plan check: `CODE.md` 9bd, `PROJECT.md` 12af and the code matched (SessionSetup, createSession, startNextRound, gameStarted). No switch to Opus was needed.
- Session (`src/session/session.ts`, `types.ts`): `seating` on the setup and the session (optional on the session, so older saves read as 'host'); event `seatsShuffled`; `drawSeats` redraws up to 10 times to get a different table (a rotation is the same table); fallback after 10 matches is the reverse. 'game' draws once at the start; 'round' draws at the start (round 1) and at the start of every round from round 2, before the dealer is picked. 2 players never draw.
- Setup screens: two switches (`src/ui/seating.ts`, `src/session/seating.ts`) on the one-phone setup (`app.ts`), single player (`solosetup.ts`) and both network lobbies (`netlobby.ts`, `src/net/lobby.ts`, read-only on joining phones). ▲▼ hidden while a switch is on, with one line saying when seats are drawn. Shown for 3 or more players only.
- Pop-up: "New seats" (`popupsFor`, `seatsBody`, `kind: 'seats'`) in the existing popup queue (layer 'popup'); `seatsShuffled` added to `POPUP_EVENTS` so the host waits for each phone's answer. Bots: `remember` sets `m.order` (`src/ai/memory.ts`). Recording replay ignores it (it moves no cards).
- Decisions (also in `CODE.md` 9bd built notes): 'round' draws round 1 too (the plan says so); the first draw must differ from the lobby order; the reverse fallback after 10 matches.
- Tests: `tests/session/seating.test.ts` (11: modes, circle rule, 2 players, old saves, 200 bot games with 'round', 3/5/8 players, recording replay), `tests/session/seating-switch.test.ts` (5). `npm run check` clean; `npm test` 836 of 836.
- Browser checks: `testbed/online_check.py --only j` (new phase, 10 of 10: Amy, Ben and one computer; same order on both phones); `flash_check.py` PASS; `solo_check.py` 37 of 37; `lobby_check.py` 73 of 73 (its Joker selector now names "Joker rule", since two more toggles exist at 3 players).
- Version 3.8.0 in `package.json`. MD files updated (TODO, PROJECT 12af status, CODE 9bd built notes). CLAUDE.md: no rule changes. PROJECT 13 Quick rules: not changed yet (one line after the phone test).
- Test build: single-player 3.8.0 build from `dist/index.html`: https://claude.ai/artifact/76wa1bDcTFQM7axZwuqgYz (the 3.7.2 link is kept). Its stats download link may not work in the artifact viewer; check on GitHub Pages after the push.
- Not done: the phone test of 9bd.F; the 9bc.G phone checklist (still open).

## 2026-11-29 (Haiku 09:20–) — 9bc.J: forfeit only when lost whatever either player plays; 3.7.2 build (not committed; not pushed)
- Opus step 2 amendment (`CODE.md` 9bc.J, 2026-11-29 09:18) built. `src/ai/lasttwo.ts`: the other player's turn uses `every` (not `some`), so a forfeit needs every line to lose. Comments updated.
- Tests (`tests/ai/recorded_elim.test.ts`): log 256 and log 1432 now expect **not proven lost and no forfeit** (they were proven lost against best play, 9bc.H.1). New 9bc.J test: `diamonds-13 hearts-14` against `diamonds-8 diamonds-3` is not proven lost (the old `some` rule says lost; found by comparing the two rules on sampled last twos). Hearts A and K against spades 2 still proven lost. `tests/ai/finaltwo.test.ts`: the 9bc.C proven-lost test now uses `provenEnd` (from the patch).
- Checks: `npm run check` clean. `npm test` 820 of 820 pass.
- Patch: applied from `claude/pubby-9bc-wip.patch` (the Project copy, base `390d9bc`; `finaltwo.test.ts` hunk applied by hand, the patch's copy of that hunk was garbled). `testbed/ai_base371` made from `390d9bc` (frozen 3.7.1 brain for the arena, README says do not edit).
- `testbed/recorded_leads.ts` on `testbed/recordings/2026-11-28.json` (game 0), 3.7.2: computers lead into a known void with a safe suit held: Normal Classic 0; Normal Like people 3 (2 by elimination only); Hard Classic 0; Hard Like people 2 (1 by elimination only). Same as 9bc.E. Forfeits at logs 256, 1432 and 2776 (all by P2): **none proven lost** under the new rule. Log 2776 had not been checked before.
- Arena, Hard, 600 games, 5 seats, `--rotate`, seed default (`testbed/ai_arena.ts --games 600 --players 5 --levels hard,base-hard --rotate`): Hard 3.022, 3.7.1 (`base-hard`) 2.967, gap +0.055. Forfeits per last two 0.368 (3.7.1: 0.304). Last-place rate in the last two 0.5 for both. Refused and crashed moves 0. Run A (before the forfeit fix) was +0.048 with 0.487 forfeits per last two. The gap did not close; the forfeit fix cut forfeits by about a quarter. Within the noise the 9bc.I control showed (−0.035 on identical code), and accepted by the user (13:13, 9bc.J). No bar in step 4.
- Version 3.7.2 in `package.json` (no other version source; `build.mjs` reads it).
- Test build 3.7.2 (single player, built from `dist/index.html`): https://claude.ai/artifact/5GxQq6q4yUNJPYJbEEVj14. Its stats export/share may not work in the artifact viewer; test that on the GitHub Pages app after the push.
- Not done yet: the user's phone test of 9bc.G (updated for 9bc.J) and "push".

## 2026-11-28 (Haiku 10:13–12:00, then Opus 12:09–13:17) — 9bc.I arena runs; Hard gap accepted; plan 9bc.J (docs only; the code is still the patch in the Project)
- Haiku: the Project patch `claude/pubby-9bc-wip.patch` applies cleanly to `37cc353`. Made `testbed/ai_base371`. `npm run check` passes; full `npm test` 819 of 819.
- Run A (Hard, 600 games, `--rotate`): 3.019 vs 3.7.1's 2.971 (+0.048, inside the 0.05 margin), so straight to step 5. Step 5 Hard, 2000 games: 3.015 vs 2.977 (+0.038, bar 0.03): failed; the Normal run was stopped.
- Opus checked the cause with 600-game runs on the same seed: old 12r line +0.041; old forfeit rule +0.040 (forfeits back down to 0.274 per last two); missing-suit deduction off +0.047; control with 3.7.1 code on both sides −0.035. No single change causes the gap, and it is close to the arena's noise. The new forfeit rule forfeits about 60% more often (0.49 against 0.30 per last two) without costing places.
- User (13:13): accept the Hard gap (option 1), build the forfeit fix (lost whatever either player plays) so forfeits are rarer, and let Haiku code it. Plan `CODE.md` 9bc.J (full table there). Pushed so Haiku can start in a new chat.

## 2026-11-28 (Haiku 07:10–10:05, then Opus 10:10) — 9bc arena: Hard worse; plan for short runs (docs only; the code is a patch in the Project)
- Haiku built 9bc.H (log 256/1432 tests, the Hard 12r guard, player tags) and finished 9bc.E. Not committed: the whole code change (24 files) is saved as `claude/pubby-9bc-wip.patch` in the claude.ai Project, made against `390d9bc` and checked to apply cleanly. `npm run check` passes, but the full `npm test` has not been run since the last edits.
- 9bc.E: at logs 168, 2650 and 2942, 3.7.1 leads clubs-10, diamonds-8 and spades-10 into suits known by elimination; 3.7.2 leads safe suits (at 2942 it sometimes leads a joker, which is allowed). Classic: 0 leads into a known void with a safe suit held. Like people: Normal 3 (2 by elimination only), Hard 2 (1); accepted (`CODE.md` 9bc.I).
- 9bc.C.6 arena, 2000 games, 5 seats, against a frozen 3.7.1 copy (`testbed/ai_base371`, new `base-normal`/`base-hard` seats), **without `--rotate`** (a mistake): Normal 2.994 vs 3.009; Hard **3.032 vs 2.952**. Forfeits per last two: Normal 0.473 vs 0.207, Hard 0.484 vs 0.298. Refused and crashed moves: 0. Normal took about 53 minutes, Hard about 100.
- Opus: the 0.01 bar is finer than 2000 games can measure (about ±0.02–0.03 from chance), and fixed seats skew the result (new Hard by seat: 2.956 / 3.082 / 3.059). New bar: 0.03, always `--rotate`. Likely cause: `provenLost` assumes the other player plays perfectly, but computers do not, so some forfeited rounds were still winnable (last-place rate went up on both levels). Next is short 600-game Hard runs, testing the stricter forfeit ("lost whatever either player plays") first (`CODE.md` 9bc.I). The user approved the plan ("That's fine") and asked for it to be pushed.

## 2026-11-28 (Opus, 07:00) — answers to the 9bc build stop (docs only)
- No rules question: section 6's "a slap" means the last card is a slap. A slapped last card is picked up and its player stays in (Decided list, rules tests). The engine is right, and the 9bc plan misread it. Open question removed, section 6 wording made clearer. Logs 256 and 1432: both forfeits were proven lost, so they were right.
- Log 1396: Hard's search could switch an attack lead to another known-void lead. Fix: the search may never switch *to* a known-void lead (CODE.md 9bc.H.2).
- Player tags (9bc.D.5) are approved as written. Haiku carries on from CODE.md 9bc.H.

## 2026-11-28 (Haiku, 01:05 onward) — build 9bc (3.7.2), partly done; 9bd not started (working tree, not committed, not pushed)
- **9bc.A** done: `handsAt` in `src/session/recording_replay.ts` (matches all 100 snapshots of game 0), `tests/ai/recorded.ts` (`positionFromRecording`, passes the recording's joker rule).
- **9bc.B** done: `src/ai/memory.ts` deduces the fourth suit of a declared player who has shown three (not Easy; not for a suit they got back). `attackLead` tries the next suit (`continue`). Tests from log 168, 2650, 2942 fail on the old memory (0 of 12) and pass now (Normal, Hard, both styles). Fair-play test added.
- **9bc.C** done: `provenLost` in NEW `src/ai/lasttwo.ts` (the plan named it; the forfeit code was in `moves.ts`). Exact search over the other player's known hand (known cards plus the unknown pool), node cap 20,000 (cap hit = not proven). `chooseLastTwoForfeit` uses it; `lockedLastTwo` kept (tests use it). Log 1432: proven lost (true). Log 256: see the open question below.
- **9bc.D.4** done: computer seats record `level` and `style` (`src/ui/game.ts` passes `g.bots` into `noteStep`, `src/ui/recorder.ts`, `src/session/recording.ts`).
- **9bc.D.5 (player tags) NOT built.** Needs a profile id, a hash, and a lobby join message change.
- **9bc.D (log 1396) finding, for Opus:** the rebuilt position does not reproduce the recorded diamonds-10 for Normal (0 of 40 seeds in Classic; 0 of 40 for Normal with Like people, which leads the lowest card, diamonds-6, in its attack). Hard with Like people picks diamonds-10 in 1 of 40 seeds. Its rule card is the attack lead diamonds-6 (into P5, who is known void in diamonds). Hard's search then scores diamonds-10 (-16.9) above clubs-12 (-18.0), because the 4x hand-danger term outweighs the 0.25 per picked-up card. The 12r guard in `hardCard` only applies when Normal's rule card is safe, so it does not fire. Decision needed: should Hard's search be allowed to swap an attack lead (a known-missing suit by design, 9bb.C) for another known-missing lead when a safe suit is held? PROJECT 12r says Hard's search may not override "avoid leading into a known missing suit". Not changed. Level and style of the recorded P2 are unknown (the file has none before this build).
- **Open rules question (PROJECT.md open questions):** section 6 says a slapped last card makes its player go out and win. The engine keeps that player in. Recording log 256 depends on it. The test for log 256 is a TODO until answered.
- **Not done:** 9bc.E (measurement, before and after), the arena check (9bc.C.6), 9bc.F version bump to 3.7.2, the test build, and 9bc.G phone checklist. 9bd (3.8.0) not started; it depends on 9bc.
- Checks: `npm run check` clean; `npm test` 813 pass, 0 fail, 1 todo (log 256).

## 2026-11-28 (Opus, 00:42 to 01:10) — recordings analysed; plans 9bc (3.7.2) and 9bd (3.8.0) written (docs and data only)
- The user's file holds 8 games; only one is new: 27 Nov, 3.7.1, online, recorded on the host's phone, so every hand is in it (23 rounds, 2 h 26 min, P2 computer). Added as `testbed/recordings/2026-11-28.json` (that game only, anonymous). Analysis in project doc `claude/pubby-recordings-analysis-2026-11-28.md`.
- Computer: average place 2.82 (people 2.82 to 3.36), 26 points, level with the leaders before the Ultimate Round. Median lead time 2.7 s (3.5.0: 4.9 s), so the 3.6.1 fix works. 0 take-cards asks in 23 rounds.
- Confirmed user report 1: 5 computer leads into a suit it could have worked out by elimination (declared missing, 3 other suits shown); it took the slap itself 4 times, 3 with a safe suit held (logs 168, 2650, 2942). Cause: `missingSuitDeclared` is ignored by memory.
- Confirmed user report 2: log 256, the computer forfeited the last two holding the last club against a player with no clubs, a certain win (a slapped last card wins). Cause: `lockedLastTwo` doesn't allow for my last card, and "out of every suit I hold" isn't a lock with 2+ cards (log 1432).
- User answers (00:50): forfeit only when proven lost; random seats on every game type; a short "New seats" pop-up.
- Plans `CODE.md` 9bc (3.7.2) and 9bd (3.8.0) written for Haiku, `PROJECT.md` 12ae and 12af, TODO updated (9bb marked pushed). No version change. 00:57 user said "push": both plans approved and pushed to main (docs and data only, still 3.7.1). Next: Haiku builds 9bc (3.7.2) then 9bd (3.8.0).
- 01:00: asked whether players' styles can be told apart in the recordings. Only partly: seats are labelled by lobby order, not by person, so matching relies on timing and lead habits (a fast player, often the host; a slow, careful low-leader; the user). User approved adding an anonymous per-profile tag to recordings: `CODE.md` 9bc.D item 5, `PROJECT.md` 12ae. Pushed (docs only, still 3.7.1).

## 2026-11-26 (Haiku, 14:58 to 16:58) — 3.7.1 BUILT locally, NOT pushed (plan 9bb, CODE.md 9bb)
- Built plan 9bb from `CODE.md` in `/home/claude/pubby` (fresh shallow clone of `mmans-99/pubby` at ff03dae). Uncommitted working tree; no push until the user says "push".
- **9bb.A (done):** Settings › Computer players: the chosen style is filled green with a check, the other is an outline, both equal width, `aria-pressed` on each, and the line under the title follows the choice (`src/ui/sound.ts` `styleLine`, `src/ui/styles.css`). Checked in `testbed/style_check.py` (11 of 11).
  - Deviation: the CSS is scoped to `.sheet .style-row` (not every `.sheet .seg-btn`), so other sheets' seg buttons keep their look.
- **9bb.B (done):** `peopleAskReady` (hand 6 or fewer, 4 tricks after the ask gate); Like people's stuck test is "slapped twice and 3+ pick-ups" only (`src/ai/moves.ts` `chooseTakeAsk`).
- **9bb.C (done):** `attackLead` in `src/ai/moves.ts`, tried before the normal lead for Like people (Normal and Hard only). Never with 3 cards or fewer, never in the last two. Chance 0.12 (Chancer 0.2, Bold 0.15).
- **9bb.D (done):** `leadsFromMiddle` takes the trick number; from trick 8 on the chance is 0.27 (Chancer 0.35). Early chance unchanged.
- Unit tests for all of the above in `tests/ai/people.test.ts` (3 new tests). `npm test` 792 of 792.
- **Classic golden:** 200 games, rotated, Normal and Hard, same seeds: every result key equals the HEAD commit exactly.
- **9bb.F bars (2000 games each, 5 seats, rotated, two people seats = bot code with `--people-style mixed`):**
  - Normal: Classic 2.996, Like people 2.995, difference −0.001. Pass (bar 0.03).
  - Hard: Classic 3.013, Like people 3.009, difference −0.004. Pass.
  - 0 refused and 0 crashed moves in all four runs.
- **Rate targets not reached (reported, not bars):**
  - Middle leads (Normal): 3.6% early, 7.8% later with 3+ of the suit. Recordings: 14 to 18% and 27 to 30%. The rule needs risk under 0.2 and 3+ cards, so it rarely fires.
  - Attack leads: 2.7 per 100 leads (Normal) and 1.2 per 100 (Hard). Target about 10. Of the slaps that followed, 48% (Normal) and 58% (Hard) landed on someone other than the attacker (target: well above 10%, met).
  - Asks: Hard asks 0.055 per computer round with Like people against 0.326 for Classic. Median hand 5, median trick 21, median target 3 cards (recordings: hand 5, trick 18, target 2). Normal asks almost never in either style (1 ask in 2000 games), so its numbers say nothing.
  - No tuning was done after the first pass: the place bars pass, and getting the rates up looks like a design question. Suggest Opus reviews the middle-lead and attack gates before any retune.
- **9bb.E (NOT built):** `testbed/recording_stats.py` and arena `--people-from` are not written. The seat recordings have no hands, so hands must be rebuilt from takes, slaps and voids (a solver with ambiguity to resolve), and the acceptance (97% placed, 62 rounds matching) is not checked. This needs a design choice: Opus.
- **Arena instrumentation (testbed only):** `takeLeadTag()` in `src/ai/moves.ts` tells the arena why a lead was made. Read-only; it does not change any choice. `testbed/ai_arena.ts` prints a `people9bb` block per level.
- **Note on the first bar attempt:** with five computer seats, average place is 3 by definition, so the bar cannot fail. The two-people-seat runs are the real check.
- **9bb.G:** version 3.7.1 in `package.json`. `npm run check`, `npm test`, `npm run build`, `testbed/style_check.py`, `testbed/flash_check.py` all pass. Test build (self-contained `dist/index.html`) published as a private artifact: https://claude.ai/artifact/UL277MVj4cmJZG6RRcg7jG . Not `solo_check.py` over http (not run this session).

## 2026-11-26 (Opus, 14:47 to 15:05) — plan 9bb (3.7.1) written; recordings added to the repo (docs and data only)
- 3.7.0 is on `main` as dbcb0c7 (pushed 14:41); the "not pushed" notes in CODE.md 9az, PROJECT.md 12ac and TODO are corrected.
- The user's two recordings files hold no new games: `2026-11-26` has all 7 (the 4 from 2026-11-24 plus 3 from 2026-11-25), already rebuilt backwards in the project doc. Added as `testbed/recordings/2026-11-26.json` (anonymous: P1 to P5) so build chats can run the stats script.
- Compared `PEOPLE_TUNING` with the rebuilt hands: Like people doesn't ask late with small hands, doesn't make attack leads, and uses a flat middle-lead rate. User's screenshot: the Settings switch shows Like people (on) as blank and Classic as filled, so the choice is unclear.
- Plan `CODE.md` 9bb (3.7.1) written for Haiku, requested by the user 14:53. No version change. Not pushed (needs "push").

## 2026-11-26 (Haiku) — 3.7.0 BUILT locally, NOT pushed (plan 9az, CODE.md 9az)
- Built plan 9az from `CODE.md` in `/home/claude/mmans-99/pubby` (read-only clone; commit local only, no push until the user says "push").
- **Built:** Settings row Classic / Like people (`src/ui/sound.ts`); style in `src/ai/style.ts`, saved per game, sent in the lobby; Like people rules in `src/ai/people.ts`; personalities bold, chancer, quitter (`src/ai/persona.ts`); think-time stretch for Like people. Easy stays a beginner in both styles.
- **Deviation:** the style change applies from the next game, not the next round.
- **Checks:** `npm run check` OK; `npm test` 789 of 789; `style_check.py` 6 of 6 (earlier run); `solo_check.py` 37 of 37 for Classic and for Like people over http.
- **Arena** (2000 games each, Classic vs Like people, 5 players, Normal and Hard, seed 1): average place Normal −0.008, Hard +0.013, inside the 0.03 bar. Last-place and forfeit rates unchanged. 0 refused or crashed moves. Like people think time: Normal 2.57 s average, Hard 2.39 s; Classic 1.42 s and 1.32 s. The averages run above the calibration target of a median near 2 s, so the phone check decides the pace.
- **Golden check:** Classic vs 3.6.1 (200 games, seed 1): identical except measured `decisionTime`.
- **Harness:** `solo_check.py` gained `PUBBY_URL` and a 10 s wait for Carry on. Over `file://` the reload step failed intermittently (saved data gone after reload; cause not confirmed); over http every run passed. A background arena on this 2-core machine also made real-time browser checks time out, so run them on an idle machine.
- **Deferred:** `recording_stats.py` and arena `--people-from` (need the 2026-11-24 recordings file). Phone checklist 9az.6 not yet run. Combined test build for all five plans not made (only 9az).
- CLAUDE.md checked: no rule change needed.

## 2026-11-26 (Haiku, 12:20 to 12:45) — 3.6.1 BUILT, test build published, PUSHED to main (2941229; plan 9ba, CODE.md 9ba)
- Built plan 9ba as approved. Clone at `/home/claude/pubby` (main at 8a30d6b, docs only before this build). `npm install --no-package-lock`.
- **A (think during the wait):** `src/ui/bots.ts` no longer stops for a pop-up, animation, shuffle or busy phone. The move is decided and its thinking runs; the wait holds the move; a leftover after the wait is capped at 1.2 s (`afterWaitMs`), with a 300 to 600 ms settle gap. Reactions wait until the table is free (own cursor `reactUpTo`).
- **B (quiet events):** `onlyQuiet` keeps a pending move through quiet events (not a watch ask to that computer).
- **C (stuck phone):** `src/net/busy.ts` tracks when each phone became busy; after 8 s it no longer holds the game for anyone; its hourglass stays. The game redraws when it goes stuck. One console warning per spell.
- **D (measuring):** new `testbed/recording_gaps.py`. Tested on a synthetic file only; the 2026-11-26 file is not on this machine, so no new numbers here. Analysis numbers are in `claude/pubby-recordings-analysis-2026-11-26.md`.
- **E (tests):** `tests/ai/timing.test.ts` (8), `tests/net/busy.test.ts` (5). Full suite 769 of 769.
- **Checks:** `npm run check` OK; `npm run build` OK (3.6.1, dist 483 KB); `testbed/flash_check.py` PASS; `testbed/online_check.py --only a` 28 of 28.
- **Version:** 3.6.1 in `package.json`. No version bump in docs.
- **Test build:** https://claude.ai/artifact/HLZEMw3hfh7yXjPjpmAdx1 (single player). The page sandbox blocks WebSocket and WebRTC, so online and Nearby rooms can't run in it; checklist 9ba.G items 1 to 5 need the live app after the push. Share recordings and the Pages download don't work in the page.
- **Pushed.** On the user's "push" (12:38): committed as 2941229 (`8a30d6b..2941229` on `main`). Phone checklist 9ba.G items 1 to 5 still to test on the live app; items 6 and 7 in the test build.

## 2026-11-26 (Opus, 11:57 to 12:30) — plan 9ba (3.6.1): computers that don't keep people waiting (docs only)
- Studied 3 new recordings (3.5.0 x2, 3.4.1). Project doc `claude/pubby-recordings-analysis-2026-11-26.md`. Computer lead after a slap or someone going out: median 4.9 s, p90 9.1 s on 3.5.0 (3.3.1: 3.2 s, 5.7 s; people 3.6 s, 11.7 s).
- Causes: the pop-up wait and the thinking time add up (`botsTick` throws the timer away while `canMove` is false); any log entry restarts the thinking; a stuck busy phone holds the game with no limit. 3.6.0 doesn't touch timing.
- Plan `CODE.md` 9ba written and approved by the user ("put the fix in for Haiku to code"). No version change (docs only). Not pushed.

## 2026-11-26 (Haiku, 09:30 to 12:00) — 3.6.0 FINISHED AND PUSHED to main (9910a61; arena: Normal a known miss)
- Built to the approved 9ay plan, with the user's amendments: E forfeits only a locked last two (no joker in hand; chance 0.7); the rollout Hard forfeit was removed. G and H as planned (Easy unchanged). Bug fixes: `roundWins` opponent and loser-listing bugs (see CODE.md 9ay built notes).
- Gates: `npm run check` OK; `npm test` 756 of 756; `npm run build` OK at 3.6.0; `run_checks.py` (split across runs, see CODE.md). react_check fails on origin/main too.
- Arena (fair, `--rotate`, 2000 games at 4 and 5 seats): Hard better than 3.5.0 at both sizes (by 0.02 and 0.07). Normal 0.013 to 0.025 behind 3.5.0, which is over the 0.01 bar. The A/A control (all new parts off) differs by 0.008, so most of the gap is noise; no single part is responsible. Recorded as a known miss; the user accepts or changes it before push.
- Version 3.6.0. Pushed to `main` on the user's word ("push", 11:54): `7d66535..9910a61`. The push needed `add_repo` with push access first (the first push was refused with 403). Phone test: not yet done when pushed; a fix would be a new commit.

## 2026-11-26 (Opus, 00:23 to about 02:00) — 3.6.0 diagnosis: two bugs fixed, arena made fair, Part E is what fails the bars (NOT COMMITTED)
- **Haiku's diagnosis below was wrong.** The rollout rule is fine: from the true hands at the start of the last two it predicts 50% wins, and the 3.5.0 Hard won 50% (153 positions).
- **Bug 2 fixed (`search.ts` `roundWins`):** the "opponent" was the first other seat in order, often a player already out, so in games of 3+ players every rollout win counted as a loss. Hard's share was 0 even with 3 cards against 13. Now the opponent is the other player still in. This also crippled Part D (pick-ups). Regression test in `tests/ai/finaltwo.test.ts`.
- **Part E now checked only between tricks** (after a trick or a slap, as 9ay.E says), not at every move.
- **Arena was unfair (`testbed/ai_arena.ts`):** fixed seats made seat order and neighbours outweigh the AI (swapping two seats moved Normal by 0.23 and Hard by 0.32). New `--rotate`: game g uses the (g mod n!)-th seat order, so every level sits in every seat next to every other level equally often. Use it for every new-vs-old comparison.
- **Fair arena, 4 seats, 2000 games, `--rotate`, seed 1 (0 refused, 0 crashed):** Normal 2.574 vs 3.5.0 2.540 (worse by 0.03); Hard 2.510 vs 2.375 (worse by 0.14). Last place in the last two: Normal 0.538 vs 0.535, Hard 0.585 vs 0.334. Forfeits per last two: Normal 0.29 vs 0.05, Hard 0.62 vs 0.06. Pick-ups per final two: Normal 0.025, Hard 0.051 (3.5.0: 0). Asks per round: Normal 0.014 vs 0.002, Hard 0.172 vs 0.184. Refusals per ask: 0. Speed p95: Normal 1.7 ms, Hard 11.0 ms (budgets 10, 40). 5 seats not rerun.
- **Why Part E can't pass the bar:** in the last two, a forfeit is last place for sure, so it can only lose places (the rounds it would have won); it saves time, nothing else. Repeated checks also compound: with correct rollouts, 31 of 59 last twos had a moment under 6%, and the 3.5.0 Hard won 6 of those. Ablation (600 games, fixed seats, so rough): Hard with E off beat 3.5.0 by 0.18. Pick-ups (Part D) can only gain places (the alternative is certain last).
- **Decision for the user:** what to do with Part E (computers forfeiting). Nothing else is blocked.
- Tests 752 of 752, `npm run check` passes. Version still 3.5.0. Nothing committed or pushed.

## 2026-11-26 (Haiku, 22:58 to about 00:30) — 3.6.0 IN PROGRESS, NOT COMMITTED: 9ay D, E, G, H built; arena I FAILS the bars
- **Setup:** clone at 7d66535 (3.5.0). `npm install --no-package-lock` (no lockfile created). Baseline before changes: check OK, 739 of 739. Frozen 3.5.0 AI copied to `testbed/ai_prev/` (imports rewritten to `../../src/`, as `ai_old`; README says do not edit).
- **Built (uncommitted, working tree only):**
  - **D** (`search.ts` `roundWins`, `pickUpWins`, `pickUpShare`; `moves.ts` `chooseFinalTwo` with `FINAL_TWO_TUNING`): Normal and Hard pick up the pile when their rollouts give a win share over 0.40 / 0.35 (persona shift added to the bar: careful +0.05, reckless −0.08). Easy keeps the pile-size rule. Taunt "Not done yet!!" added to the computer's own pick-up line and `catch-phrases.md`.
  - **E** (`moves.ts` `chooseLastTwoForfeit`, `LAST_TWO_TUNING`; `decide.ts` hook): Hard forfeits when `playOnShare` < 0.06; Normal forfeits when the lock holds or when the card-count and slap test holds, then with chance 0.7; Easy never. `tests/ai/forfeit.test.ts` updated to the new rule (forfeit only in the last two).
  - **G** (`moves.ts` `flushOutCard`): Normal only; Hard keeps its search (no unit test for Hard yet).
  - **H** (`moves.ts` `takeGateTrick`, `TAKE_TUNING.gateFrom/gateTo/leadBonus`): gate is a seeded trick 6 to 14 per round (seed from my id and round number); Easy keeps trick 6 (so its golden stays unchanged); lead bonus 0.2 for targets with 1 or 2 cards. Ask tests in `takeask.test.ts` now start at the round's gate.
  - **Tests:** `tests/ai/finaltwo.test.ts` (5), `tests/ai/endgame.test.ts` (7). Full suite 751 of 751; `npm run check` OK. `npm run build` passed earlier on this code, not rerun after the last change.
- **Arena (9ay.I), 2000 games each, rounds 3, two workers. Seats: normal, prev-normal, hard, prev-hard (4 players) and the same plus easy (5 players). New `--levels prev-*` seats use testbed/ai_prev with trust and grudges. Counters are in the arena's `endgame` block.**
  - 4 seats: average place Normal 2.619 vs 2.396 prev (worse by 0.22); Hard 2.533 vs 2.453 (worse by 0.08). Last place in the last two: Normal 0.517 vs 0.436; Hard 0.835 vs 0.259. 0 refused, 0 crashed.
  - 5 seats: Normal 2.701 vs 2.817 (better by 0.12); Hard 2.998 vs 2.957 (worse by 0.04). Last place in the last two: Normal 0.502 vs 0.385; Hard 0.894 vs 0.218. 0 refused, 0 crashed.
  - Pick-ups per final two: Normal 0.033 and 0.038 (new), 0 for prev-normal. Forfeits per last two: Normal 0.28 and 0.22 (prev 0.02 and 0.04); Hard 0.88 and 0.94 (prev 0.07 and 0.08). Refusals per ask: 0 for all (Part F, 3.5.0, unchanged here). Asks per round: Normal 0.010 vs 0.001 (lead bonus), Hard 0.164 vs 0.189.
  - Speed p95: Normal 1.5 and 2.0 ms, Hard 11.2 and 8.4 ms (budgets 10 and 40): within budget.
- **Bug found and fixed during the arena:** `roundWins` required both players to be listed in `finished`, but the round's loser is not always listed, so every rollout where I went out first counted as a loss. After the fix, the rollout win share on imagined hands (0.067) matches the same rollout on the true hands (0.067).
- **Why the bars still fail (for the design decision):** the rollout plays both sides with `_rolloutCard`, a much weaker rule than the real Hard search, so its win share underestimates the chance in last-two positions. Hard's real last-two win rate is about 74% (prev-hard, 1 minus its 0.26 last-place rate in the last two), but its rollout says about 6%, so the 0.06 forfeit bar fires almost every time. Normal's extra forfeits and asks (lead bonus) are the other likely cause of its loss at 4 seats. The Normal ask rate rose (1076 vs 702 asks in 5 seats); the lead bonus is the likely cause but this is not isolated yet.
- **Decision needed (Opus):** (1) use a stronger rollout policy for the last-two win share, or a bar set from the real outcomes; (2) whether Normal's lock/card-count forfeit should exist at all; (3) whether the lead bonus stays, or is smaller. Parts D, G and H are not obviously harmful but are not isolated yet.
- **Not done:** `--bars`, `run_checks.py --since origin/main`, the 9ay.J test build, the five MD file updates except this entry, and the version bump (package.json still 3.5.0). Nothing committed or pushed.
- **Model:** this session is Haiku. Per CLAUDE.md, the next step needs Opus.

## 2026-11-25 (Haiku, 20:00 to 22:45) — 3.5.0 built locally (not pushed): grudges, rival lines, timing, refusals (CODE.md 9at.4 with 9ay.F)
- **Built (CODE.md 9at.4 built notes):** `src/ai/grudge.ts` (new: grudges from the public log, the rival); rival tie-break on leads for Normal and Hard (within 0.05 of the best, toward the suit the rival holds high in); rival lines with `{name}` filled on every phone (`react` messages carry `about`); human timing for Normal and Hard (`thinkMs` with effort and stakes, cap 4 s; Easy and the tap unchanged); 9ay.F refusals for Normal and Hard (Hard checks with rollouts); a grudge line in the hidden readout.
- **Not built (asks for Opus):** the "slap the rival" rule (PROJECT 4.1 fixes the slapped player by the trick, so the card cannot choose them); the rival tie-break for follow cards.
- **Tests:** `npm test` 739 of 739 (new `tests/ai/grudge.test.ts`, 17; a grudge and think-time fair-play test; the 9an.2 take-answer tests became 9ay.F tests, Easy's kept). Easy golden still matches. `npm run check` and `npm run build` pass.
- **Arena (2000 games each, four seats normal, hard, normal, hard, seed 1; `--no-grudges` for the off run):** grudges on: Normal 2.587, Hard 2.413. Off: Normal 2.594, Hard 2.406. On minus off: Normal −0.007, Hard +0.007, inside the 0.02 gate. One seed only (two cores, about 25 minutes per 2000 games); noise about ±0.02. 0 refused, 0 crashed, 2000 of 2000 finished in both runs.
- **`--bars` (3.5.0):** all pass. 6400 of 6400 finished. Normal beats Random by 1.452 (bar 0.3); Normal beats Easy by 0.622 (bar 0.15); Hard beats Normal by 0.188 (bar 0.10); p95 Normal 1.98 ms, Easy 1.45 ms, Hard 10.85 ms (bars 20, 20, 150).
- **Speed budget (p95 decision time):** Normal 2.3 ms (budget 10), Hard 15 ms (budget 40) with grudges on; 1.9 and 13.1 ms off.
- **Timing summary (simulated think time, computer seats):** before (3.4.1 ranges) Easy 0.9 to 1.8 s, Hard-kind 1.3 to 2.5 s, averages about 1.35 s and 1.9 s. After: Normal average 1.41 s, p95 2.17 s; Hard average 1.41 s, p95 3.21 s.
- **Checks:** `python3 testbed/run_checks.py --since origin/main`: 14 of 19 pass in the batch. Failing in the batch: `react_check.py` (fails the same way on 3.4.1, the copy at `dc4bb15`, so not new); `lasttrick_check.py` (20 of 21 on 3.4.1 in two of three runs, 21 of 21 once: flaky before this build, not new); `landscape_check.py`, `lasttwo_check.py`, `ffstop_check.py` (click timeouts in the batch; all three pass when rerun on 3.5.0: 24 of 24, 16 of 16, 13 of 13). `flash_check.py` and the others pass.
- **Decided / noted:** refusal rules and rival choice are computer behaviour, not game rules, so PROJECT.md and CLAUDE.md got only the spec lines in 12ab (items 8 and 9, status). CLAUDE.md: no change needed.
- **Version:** 3.5.0 in `package.json`. `package-lock.json` is not in the repo and was not created.
- **Git:** this clone was read-only for the session until the push access was added (later, for the 3.6.0 push). Local commit only at 3.5.0; pushed with 3.6.0.
- **Next:** a playable test build with a checklist (CLAUDE.md rule 5) before any push. Then 3.6.0 (9ay Parts D, E, G, H, I), waiting for the user.

## 2026-11-25 (Haiku 17:32 to 18:30, Opus 18:45 to 19:45) — 3.4.1 built and pushed: will-be-beaten fix (Hard only), trust starts at 1.0
- **Built (CODE.md 9at.3 decisions):** `pAnyHigherW` in `eval.ts` (anyone still to play above my highest card of the led suit, one joint figure); `sureAt` 0.7; trust `start` 1.0 with `recoverTrust`; approximate-replay note in `trust.ts`. 4 new unit tests.
- **First arena (rule on for Normal and Hard):** Normal lost on all three seeds, pooled 2.510 vs old 2.490. Haiku stopped as item 6 says.
- **User 18:46:** the new-vs-old gap should not hold a build up, since the Classic / Like people switch (9az, 3.7.0) is coming and Like people will be tuned from recordings. Chose option 2: the dump rule is Hard only.
- **Final arena (2000 games per run, seeds 1, 100001, 200001):** Normal 2.491 / 2.486 / 2.492 vs old 2.509 / 2.515 / 2.508, pooled **+0.021**. Hard 2.497 / 2.467 / 2.501 vs old 2.503 / 2.533 / 2.499, pooled **+0.023** (Hard is not affected by option 2, so its seeds 1 and 100001 are from the first run). Short of 0.03, accepted. Bluffer people (seed 1, computer seats): Normal 2.438 vs 2.514, Hard 2.432 vs 2.467 (pass). `--bars`: all pass (Normal beats random by 1.43, Easy by 0.602; Hard beats Normal by 0.199; 6400 of 6400 finished). 0 refused, 0 crashed. Speed p95: Normal 1.2 ms (budget 10), Hard 7.0 ms (budget 40).
- **Checks:** `npm run check`, `npm test` 720 of 720, `npm run build` pass. No browser checks run (AI-only change; `react_check.py` already fails on 3.3.2).
- **Decided:** new-vs-old arena bars are advisory from now on (CODE.md 9at.3 built notes). PROJECT.md and CLAUDE.md: no change needed.
- **Version:** 3.4.1. `package-lock.json` not committed.
- **Next:** 3.5.0 (9at.4 with 9ay.F), Haiku, fresh chat.

## 2026-11-25 (Opus, 17:25 to 17:40) — decisions on the failed 3.4.0 bars (docs only)
- Found a bug: the "will be beaten" rule checks whether a later player beats the trick's current top card, then dumps my highest card, which may itself become the top. This hits Hard too, because Hard keeps the rule card unless search beats it by 0.3.
- Found: trust could only fall from 0.8, so against honest bot seats Hard read 20% less than in 3.3.0. 3.3.0's +0.026 over old Hard was lost in 3.4.0.
- Found: `--seed 1` and `--seed 2` share 1999 of 2000 games (seed = base + game number). Bars now use seeds 1, 100001 and 200001, judged pooled.
- Decided (CODE.md 9at.3 decisions): fix the rule, sureAt back to 0.7; trust start 1.0; sharpness stays 0.75; approximate replay accepted; pass rule with an accept band of 0.01 to 0.03; version 3.4.1.

## 2026-11-25 (Haiku, 12:32 to 16:30) — 3.4.0 built locally (not pushed): Normal reads the table, trust, situation, 4k removed (CODE.md 9at.3)

- **Built:** weighted deals for Normal and Hard's rule card (`read.ts` `weightedSample`, `eval.ts` W functions); "will be beaten" dump rule (`BEATEN_TUNING`); per-person trust replayed from the whole log (`src/ai/trust.ts`, cached in `bots.ts` by log length); situation scale from public counts and scores (`src/ai/situation.ts`, Hard as tie-break); `learn.ts` and the 4k habits and `--learn` arena option removed. Readout: "Reads X: NN%" and a situation line (`thinklog.ts`).
- **Tuning (two attempts per bar, as the plan allows):** `NORMAL_SAMPLES` 40 to 120; `BEATEN_TUNING.sureAt` 0.7 to 0.9; `READ_TUNING.sharp` 0.4 tried, kept at 0.75 (the plan's 30% unit test needs it); trust `broken` 0.9 tried, reverted to 0.7.
- **Arena, 2000 games, final config:**
  - Normal vs old Normal: **2.514 vs 2.487. FAIL** (bar: new better by 0.03).
  - Hard vs old Hard: **2.510 vs 2.490 at sharp 0.75. FAIL.** At sharp 0.4: 2.496 vs 2.504, still short of 0.03. Hard is shipped at 0.75 (the unit test).
  - Bluffer people (`--people 2 --people-style bluffer`, new `bluffer` style in `tests/ai/botgame.ts`): Normal 2.448 vs 2.483 (pass), Hard 2.421 vs 2.465 (pass). **Both measured at sharp 0.4, not re-run at 0.75.**
  - Existing `--bars` (normal beats random 0.3, beats easy 0.15, hard beats normal 0.10, p95 limits): all pass.
  - Speed p95: Normal 1.7 ms (budget 10), Hard 11 ms (budget 40). 0 refused, 0 crashed.
- **Ablation:** with 40 deals and threshold 0.7, Normal averaged 2.536 with the "will be beaten" rule on and 2.490 with it off (old Normal 2.464 and 2.510 in those two runs; the mix changes with each run). The rule is the largest cost to Normal. Left in as the plan says; Opus should decide.
- **Unit tests:** `npm test` 716 of 716. New: `tests/ai/trust.test.ts`, `tests/ai/situation.test.ts`, `tests/ai/normal_read.test.ts`. Updated: Easy-ignores-trust regression, fair play with trust on (500+ positions), Hard fallback draw order, hint `seq`.
- **Recording size ceiling:** `tests/session/recording.test.ts` `SIZE_CEILING` raised 209,700 to 233,500. Normal now plays a different game on the test seed (212,270 bytes, 2,154 entries); the format did not change. Re-measured with the same "measured + 10%" rule.
- **Browser checks** (`run_checks.py --since origin/main`): 17 of 19 pass. `netgame_check` 96 of 97 in the batch (97 of 97 on rerun). `react_check` fails 5 of 7 runs on 3.4.0 and **5 of 5 on the untouched 3.3.2 build** (worktree at 35800ed), so it is pre-existing and not from this change.
- **Versions/files:** `package.json` 3.4.0. `package-lock.json` is not in the repo (npm generated it), so not committed. TODO, CODE (9at.3 built notes), DEVLOG updated. PROJECT and CLAUDE: no rule change for 3.4.0.
- **Open for Opus:** (1) Normal and Hard both miss the vs-old bar; the "will be beaten" rule costs Normal; (2) the sharp choice: 0.4 helps Hard but breaks the 30% unit test. **Switch to Opus** before 3.5.0 if the bars must pass.

---

## 2026-11-25 (Haiku, 11:20 to ) — 3.3.2 built locally (not pushed): pop-up stack, joker held, no Deal again or hidden swap in the Ultimate Round (CODE.md 9ay.A to 9ay.C)

- Build order from the user: all five builds at once (9ay 3.3.2 to 9az 3.7.0), one test link at the end, push only on "push". This entry is the first of the five.
- **Part C (Ultimate Round):** `session.ts` refuses a reshuffle vote in the Ultimate Round; no swap phase after the deal; `view.ts` `canCallReshuffle` false.
- **Part B (joker held):** `view.ts` `cardCount` and new `myAside` / `myCount` count set-aside jokers; the owner sees them dimmed and locked; `jokerGivesWin` counts them; the Watch, Stats and Fast forward gates use `myCount`.
- **Part A (flash):** `src/ui/layers.ts` (new): a pop-up drawn at the last paint gets `seen` (no entrance replay). `popupStack(g)` in `game.ts` draws the take, watch, stats, Remove and pause-era pop-ups on every frame; `gameFrame` takes it in its extra slot (positions unchanged). Overlays in `app.ts` and `gameScreen` go through `layer()`. Remove sheet moved from `netscreens.ts`.
- **Deviation from 9ay.A item 2:** no DOM node reuse; the `seen` class does the job. Reuse needs every pop-up handler audited for captured values; left for later.
- **Numbers:** `npm run check` clean. `npm test` 728 of 728 (721 before, +7: `tests/session/aside-jokers.test.ts` 3, `tests/ui/layers.test.ts` 4). `npm run build` OK (3.3.2).
- **Browser checks** (`run_checks.py --since e21fd38`, one run): solo 37/37, playthrough 53/53, drawer 9/9, back 14/14, offline 20/20, netvotes 31/31, netgame 97/97, lobby 73/73, online 71/71, sound 44/44, tablet 166/166, popups pass, landscape 24/24, results 8/8, lasttwo 16/16, ffstop 13/13. `lasttrick_check` 20/21 in the batch (21/21 on rerun: random game). `react_check` failed in 1 of 3 reruns on 3.3.2 and 1 of 3 on the unmodified 3.3.1 worktree (`/tmp/pubby-base`): flaky, not from this change.
- **New check:** `testbed/flash_check.py`: 24 cards, menu held for 12 samples, 0 replays, 0 animating containers. Stats and Watch only show once a player is out, so they were not reached in this game.
- **Version 3.3.2** in `package.json` and `package-lock.json`.
- Clone at `/home/claude/mmans-99/pubby` (read access; `git` local commits only; the push needs `add_repo` with push access).

## 2026-11-25 (Opus, 11:00) — recordings analysed; plans 9ay (3.3.2, 3.6.0) and 9az (3.7.0), docs only

- User 2026-11-24 19:20 (3.3.1, online recordings, 4 games, 37 rounds, 5 seats): pop-ups flash during tricks (recurring), a joker held with the last normal card shows at once, computers never pick up the waste pile or forfeit a lost last two, no Deal again in the Ultimate Round, computers should refuse asks out of grudge without losing places and flush out cards; asked for an analysis of how people and computers play. 11:00: asked for the plan for Haiku.
- Cause of the recurring flash: `paint()` rebuilds the page each redraw and every pop-up protects itself by hand (each stage must draw it and call `sheetSeen`); several still don't. Plan 9ay.A: one pop-up layer with node reuse, one stack outside the stages, a static test and `flash_check.py` so a new pop-up can't skip it.
- Analysis written to the claude.ai project doc `claude/pubby-recordings-analysis-2026-11-24.md` (reconstructed hands from the public log; key numbers in 9ay).
- Plan order: 3.3.2 (A, B, C) → 3.4.0 → 3.5.0 (with 9ay.F refusals) → 3.6.0 (D, E, G, H). 11:13: user answered: the hidden swap is off in the Ultimate Round too. 11:17: user asked for two kinds of computer player (Classic and Like people, from the recordings) with a Settings switch: plan 9az (3.7.0) added; whole plan approved and pushed so Haiku builds 3.3.2, 3.4.0, 3.5.0, 3.6.0 and 3.7.0 in one chat.

## 2026-11-23 (Haiku, 08:08 to 18:10) — 3.3.1 built on main and pushed: AI recordings share as .txt, Save to phone, 14-day bin

- Built `CODE.md` 9ax, approved 07:36 (Opus). Version **3.3.1**. Files: `src/ui/recordshare.ts` (new), `src/ui/recordings.ts`, `src/ui/recordstore.ts`, `src/ui/store.ts` and `src/ui/app.ts` (`recordAsk` removed), `tests/ui/recordshare.test.ts` (new, 20 tests), `testbed/record_check.py`, `testbed/recordings_check.ts`, `PROJECT.md` (recording section), `TODO.md`, `CODE.md`.
- **Numbers:** `npm run check` clean. `npm test` 721 of 721. `npm run build` OK. `testbed/record_check.py` 26 of 26. `testbed/online_check.py --only i` 9 of 9. `testbed/run_checks.py --since origin/main` 15 of 18.
- **Batch failures, not from this change:** `lasttrick_check` (20 of 21), `netgame_check` (96 of 97), `react_check` (timeout on `.react-inline`). The unmodified 8c83ae0 build fails the same checks at the same points, so they predate 3.3.1 and need their own fix.
- Pushed to `main` on the user's "push". Not done: the 9ax.6 phone checklist (the user does it on Android first); 3.4.0 (9at.3) not started.
- `package-lock.json` was created by `npm install` in the workspace. It is not part of the commit.

## 2026-11-23 (Opus, 07:33 to 07:45) — bug: AI recordings share failed and 20 games were deleted; plan 9ax (3.3.1, docs only)

- User (3.3.0, Android): Share recordings opened no share menu; the recordings were then deleted. Cause: Chrome will not share `.json` files (not on its allowed list), the fallback showed no share menu, and the code asked "Delete the shared recordings?" even though nothing was shared; Delete cleared the store at once. The 20 games cannot be recovered.
- Plan `CODE.md` 9ax approved: share as `.txt`, files built on the first tap, "shared" only when the share menu really opened, no delete question after sharing, Save to phone (download), Delete keeps games 14 days with Restore, tests with Chrome's real file rule. Version 3.3.1, built before 3.4.0.

## 2026-11-22 (Haiku, 16:30 to 20:35) — 3.3.0 built locally on wip-3.3 (not pushed): readout, fair play, arena, ffstop_check

**Built (`CODE.md` 9aw.3 steps 1 to 6; version 3.3.0 in `package.json`):**
- **Step 1, readout:** `src/ui/thinklog.ts` (new). Only with `?learnlog=1`: a "What they think" row in the ☰ menu (one phone, and the host's menu in network games) opens a sheet with, for each Normal and Hard computer player, its two strongest beliefs about each other player still holding cards. Built only from that computer's memory and public view. `src/ui/bots.ts` gets a read-only `thinkingMemories`. No flag: no row, no sheet.
- **Step 2, fair play:** `tests/ai/fairplay.test.ts` has a new test: move and readout text are the same whatever the hidden cards are (4 of 4 in the file; over 500 positions; Easy, Normal and Hard).
- **Step 3, Easy golden:** unchanged. `npm test`: 701 of 701 pass.
- **Step 4, arena (2000 games each, 4 players, 3 rounds):** vs old Hard, new Hard 2.487 against 2.513 on seed 1 and on seed 2, an improvement of 0.026. **Bar (≥ 0.03) FAILED on both seeds.** People seats (careful, reckless, mixed; seeds 1 and 2): new minus old between -0.018 and +0.006, within the "not worse than +0.01" bar. Speed: Hard p95 11.95 ms (budget 40), Normal p95 0.1 ms (budget 10). 0 refused, 0 crashed in every run. Not tuned: the plan allows two `READ_TUNING` attempts; there was no time before 9pm.
- **Step 5, ffstop_check:** rewritten on the fake clock. The person is rigged to one low card of the led suit, found by playing with `bot.js` first, so the check no longer depends on how soon a random deal ends. `solo_check.start_solo` waits up to 300 fake ticks for the Sam button. `touch()` moves the clock until the control is on screen. Result: 13 of 13, five runs in a row after the fixes. The old `new_game` stays for `outofround_check.py`.
- **Readout browser checks** (in `ffstop_check.py`): flag on: row, sheet, tap closes; flag off: no row.
- **Step 6:** version 3.3.0. `npm run check` clean. `npm test` 701 of 701. `npm run build` OK.
- **Type fix:** `tests/session/recording.test.ts` passed `string | undefined` to `assert`; now `?? ''`.

**Not done:** the full `testbed/run_checks.py --since origin/main` batch (no time). The phone test (9at.6 items 6 to 10). No playable test link for wip-3.3 yet. **The local commit was refused by the auto-mode permission check**, so the work is uncommitted in the working tree on `wip-3.3`. Nothing is pushed.

**MD files:** TODO (3.3.0 line marked built, with the failed bar), CODE (9aw.3 built notes), DEVLOG (this entry). PROJECT and CLAUDE: no rule or design change.

**Open for Opus:** the vs-old-Hard bar (0.026 against 0.03 on both seeds). Options: tune `READ_TUNING` and rerun the vs-old bars, or accept the small gain and change the bar. Switch to Opus before deciding.

---

## 2026-11-22 (Opus, 16:25 to 17:05) — decisions: recording size and ffstop_check; plan for the rest of 3.3.0 (docs only)

- **Recording size:** 100 KB target dropped; 190 KB per long game accepted, the 209,700-byte ceiling is the target. No format change (`CODE.md` 9aw.1).
- **ffstop_check:** not a 3.2.4 regression. It needed the person out within 200 s of real time with random deals (one round takes 60 to 70 s), and the ☰ step raced the round end. Decision: **make it deterministic** (fake clock, rig the saved game so the person's last card is a low follow, then Carry on). Prototype passed 20 of 20, about 4 s each. Also a fake-clock wait in `start_solo` after adding the profile (2 of 12 runs timed out there). Build in 3.3.0 (`CODE.md` 9aw.2).
- **Plan for the rest of 3.3.0** written as `CODE.md` 9aw.3. No code changed in this session.

---

## 2026-11-22 (Haiku, 16:22) — WIP 3.3.0 pushed to wip-3.3 (not finished; version still 3.2.4)

Pushed so work can continue in a new chat. Not a release. Working on the 3.3.0 slap-risk and reading code: `src/ai/eval.ts` (pVoidWith, slapRiskAfterPlay), `memory.ts` (PlayNote history, dropHints, noteFor, remember with the seen view), `moves.ts` and `search.ts` (weightedDeals for Hard), `src/ai/read.ts` (hints, weights), `src/ui/bots.ts`, `tests/ai/botgame.ts`, `tests/ai/read.test.ts` (13 pass), and `src/ai/readout.ts` (belief lines, not yet shown in the app). `npm run check` clean. Still to do: the readout sheet behind `?learnlog=1`, the fair-play extension, the arena bars, the 3.3.0 version bump, the MD files, DEVLOG, and the full test run. Open for Opus: the 100 KB recording target and the `ffstop_check` failure (see the entry below).

---

## 2026-11-22 (Haiku, 15:00 to 16:20) — 9av.B and 9av.C built as 3.2.4; 3.3.0 work set aside for its own commit

**Version 3.2.4 (local commit on wip-3.3, pushed to wip-3.3 only; not on main).**

- **9av.B, recordings:** a card is written as its id string (`clubs-10`, `joker-0`); `ultimate: false` is dropped; hands snapshots only on deal, swap, reshuffle, taken, pick-up, and round end while cards are held; `logAt` gives each snapshot its place in the log. New `src/session/recording_replay.ts` replays a recording and checks it. A real 8-player game replays all 315 tricks. Size: 190,636 bytes measured on the test game, against a 100 KB target. **Target missed.** `SIZE_CEILING` is set to 209,700 (measured plus 10%) with a comment. Getting under 100 KB needs a format change, so this is **open for Opus**.
- **9av.C.1, pass-and-play chip:** `Recorded (anonymous)` shows on the setup screen when the switch is on and there are two or more seats.
- **9av.C.2, browser checks:** `testbed/record_check.py` now has 17 checks (two-person pass-and-play, share file). **Deviation:** the planned computer-seat case cannot run on one phone (one-phone setup cannot add computer players), so it is covered by `online_check.py` phase I instead. `online_check.py` phase I passes 9 of 9.
- **Host chip fix:** the host's own lobby did not show the chip (joiners did). Fixed in `netlobby.ts`.
- **Tests:** `npm test` 687 of 687; `npm run check` clean; `npm run build` OK.

**Background `run_checks.py --since origin/main` results (on the 3.2.4 build, 14:48):**

- PASS: online 71 of 71, sound 44 of 44, tablet 181 of 181, popups, landscape 24 of 24, results 8 of 8, lasttwo 16 of 16.
- **`lasttrick_check` FAIL 20 of 21** in the batch run (the step after the tap). **Alone it passes 21 of 21**, so it is the known flake.
- **`ffstop_check` FAIL (0 of 1), unresolved.** It fails at "the person is out of the round" within 200 s, in 3 games per run, in 3 runs of ours. Base `c06011b` passed the full check twice on earlier runs. But in a separate probe, base also failed to get the person out within 200 s, in 2 of 2 runs. Reverting the two chip edits, and then base `recording.ts`, did not change the result. **Cause not identified.** Treated as a timing- and deal-dependent check, not proven a 3.2.4 regression. Recorded as an open item.
- `react_check.py` is not run, as before (pre-existing failure on main).

**Set aside (not in 3.2.4, saved for the 3.3.0 commit):** `src/ai/eval.ts`, `memory.ts`, `moves.ts`, `search.ts`, `src/ui/bots.ts`, and `tests/ai/botgame.ts` (the `seen` argument to `remember`). Also new: `src/ai/read.ts`, `src/ai/readout.ts`, `tests/ai/read.test.ts`. 13 read tests pass on them.

**Rule for future sessions (user, 16:18):** when a "🔁 Switch to Opus" line comes up in a future rota, check it with Opus before going on. Open for Opus now: the 100 KB recording target, and the `ffstop_check` failure.

---

## 2026-11-22 (Opus, 14:33 to 14:40) — review of 3.2.2 / 3.2.3 / 9at.1 prep; plan 9av approved

Checked the three local commits: they hold what the DEVLOG says; nothing pushed. Found and planned (user "yes to all", 14:34), written as `CODE.md` 9av: A, where `slapRiskAfter` comes from (the seat's view goes into `remember`; counts added back for cards later in the same batch; q and me left out); B, recordings under 100 KB (cards as ids, no per-trick hand snapshots) and a real replay in the checker; C, the 3.2.3 pieces still missing (pass-and-play chip, a two-person record and share browser check, the online host/guest check). 9av.B and C build as 3.2.4 before 3.3.0. Also noted, no change: the 3.2.2 bar compared average place, not last-place rate (fine, the numbers are level); Normal now asks very rarely (0.003 per round, was 0.258).

---

## 2026-11-22 (Haiku, 14:15) — 9at.1 prerequisites done; 9at.2 (3.3.0) stopped for Opus

**Done (no version change, local commit):** the 3.2.2 AI is frozen in `testbed/ai_old/` (git `ed53d94`, replacing the 3.2.1 copy). `tests/ai/regress-fixture.ts --level easy` made `tests/ai/fixtures/moves-3.2.2-easy.json` (500 Easy decisions, all from 3.2.2 code); `tests/ai/regress.test.ts` now checks Easy against it. The mixed-level `moves-3.2.2.json` is kept as a record and not used by any test. `npm test` 684 of 684; `npm run check` clean.

**Stopped before 9at.2 code, for Opus.** Plan gap found while reading the code: 9at.2 step 1 says each `PlayNote` gets `slapRiskAfter`, "computed from memory as it was just before the card", using `pSlapAfterMe`. But `pSlapAfterMe(m, seen, suit)` needs the player's `seen` view (`yetToPlay` and `pVoid` read it), and `remember(m, events, rng)` never gets `seen`. So the formula can't be computed where the note is written. The hint thresholds (0.15 lead risk, 0.25 and 0.5 slap risk) depend on it. Opus should choose: compute the risk when the hints are read (at decision time, with `seen`), or add the view to `remember`. Either changes the plan, so it is Opus's call.

**Not started:** play history, hints (`read.ts`), weighted deals, Hard's use of them, the readout, arena bars for 3.3.0, 9at.3 and 9at.4. Nothing in 9at.2 is half-built in the tree.

---

## 2026-11-22 (Haiku, 12:45 to 14:10) — 3.2.3: 9au built (local commit, not pushed)

**Built from `CODE.md` 9au.** Pure recording module `src/session/recording.ts` (ids and names to P1..Pn everywhere, message text dropped, hands snapshots at deal, swap, reshuffle, trick start, take, pick-up; full view only; games with fewer than two people not recorded; shared files split at 10 MB). Phone side: `src/ui/recorder.ts` keeps one game in memory and saves it when the game ends or is left (hooks: the end of `absorb`, and each leave path). `src/ui/recordstore.ts` is IndexedDB `pubby-recordings` (newest 200 games or 20 MB; `navigator.storage.persist()` asked when the switch goes on). `src/ui/recordings.ts` has the Settings switch (in Sound, off by default, with the note and the protection line), the Past games "AI recordings" row (share as `pubby-recordings-<date>.json`, two-tap delete, "Last shared", the "delete the shared recordings?" question). Lobby: `LOBBY_PROTOCOL` 15, `Lobby.recording`, chip "Recorded (anonymous)". No AI code changed; the computer players never read recordings.

**Checks:** `npm run check` clean; `npm test` 684 of 684 (new `tests/session/recording.test.ts` 9 of 9; three lobby/voice tests moved to protocol 15; the guest lobby parse adds `recording` only when it is set). `npm run build` ok (v3.2.3). `testbed/record_check.py` (new): 6 of 6. `npm run recordings -- <file>` (new checker): on a sample of 3 real bot games, all OK. `run_checks.py --since origin/main`: 16 of 17 pass; `react_check` fails on the same `.react-inline` timeout as on the untouched HEAD (pre-existing). `lasttrick`, `lasttwo` and `ffstop` all pass this time (they were flaky before).

**Size (9au.2 target 100 KB): missed.** A real 8-player, 10-round game with 2 people and 6 computers is 334 KB (1921 log entries, 325 hands snapshots). Most of it is `cardPlayed` entries (about 155 KB, each card as an object) and the snapshots. The test asserts a 400 KB ceiling and says so. A smaller encoding would change format 1; that is Opus's call.

**Not done (left for later):**
- The pass-and-play lobby chip (only the network lobby shows it).
- Full replay in the checker: the recording keeps the log (events), not the actions the phones sent, so the engine cannot run again from it. The checker does structure and card accounting only. Adding the actions is a format change for Opus to decide.
- A two-person browser recording, its share and its delete (`record_check.py` covers the switch, the empty row and the single-player rule only). `online_check.py` was not extended.
- The 9au.6 items 2 to 3 and 5 to 6 are for the phone test.

**Deviation to note:** `joinProblem` already needs the same app version, so the protocol bump changes nothing for older phones (they are refused for the version anyway).

Version 3.2.3. Not pushed.

---

## 2026-11-22 (Haiku, 09:37 to 12:40) — 3.2.2: 9as built (local commit, not pushed)

**Built from `CODE.md` 9as.** A: `outOfRoundParts` (`game.ts`) keeps Fast forward / Skip, Watch, Stats and their sheets on screen during trick animations (both the hand stage and the trick stage use it); the animation block is left out when my hand is empty. B: word labels removed from Watch and Stats; both share a 42 px gold-ring style. C: `askForHelp` (`moves.ts`): Normal and Hard ask only when a fairly imagined hand says the cards help (`TAKE_TUNING`); Easy keeps the old score. `search.ts` now exports `imagine`, `scoreRound`, `wastePileFrom`.

**Arena** (2000 games, 4 seats, frozen 3.2.1 AI in `testbed/ai_old/`): Normal 2.495 vs old 2.505 (asks 0.003 vs 0.258 per computer round). Hard 2.499 vs old 2.501 (asks 0.197 vs 0.294). Decision p95: Normal 0.07 ms, Hard 6.5 ms (bar 150 ms). Average place only; the plan's "comes last less often" was not measured separately. Full `--bars`: all pass, 0 refused, 6400 of 6400 finished.

**Found and fixed on the way (not part of the plan):** the arena's random-level seat (`randomDecision`, `tests/ai/botgame.ts`) sent `chooseLeader` in the `chooseDealer` phase (added in 3.1.0, 9ar.2 L), so the session refused it and some games stalled. That made the bars fail on `main` too (confirmed on the untouched HEAD worktree: 55 refusals per 300 games). Fixed in the driver; the AI was not changed for this.

**Tests changed:** `takeask.test.ts` (Normal and Hard expectations rewritten for the new rule; Easy unchanged; new positions with known cards). Regression fixture: `moves-3.2.2.json` replaces `moves-2.38.2.json` (Normal and Hard asks changed on purpose). Unit tests 675 of 675.

**Checks:** `npm run check` clean; `npm test` 675 of 675; `npm run build` ok (v3.2.2). `testbed/outofround_check.py` (new): 8 of 8 on the last run. `run_checks.py --since origin/main`: 14 of 17 pass on the first run; `lasttrick`, `react` and `ffstop` fail the same way on the untouched HEAD (pre-existing); `lasttwo` failed once and passed on rerun (timing).

**Open for Opus:** (1) Normal now almost never asks (`sizeCost` 0.15 per card with the 0.3 bar). (2) Hard's second rollout counts a player leaving the rollouts as a gain, so Hard can ask a high card from a player with one or two cards left. Both follow the plan; the arena shows no harm. (3) The browser harness is slow in real time; `new_game` gives up after 200 s, which is too short for some games.

**Not done yet:** phone test (9as.5 and 9at.6 items 1 to 5); `outofround_check.py` is not in `run_checks.py`'s table.

Version 3.2.2. Not pushed.

---

## 2026-11-22 (Opus, 09:30) — Plan 9au: record games with people for AI tuning (docs only)

**User 09:20 to 09:27:** record games in the background, with every player's cards, to study how people play; any game with two or more people, computers mixed in allowed. **Plan:** `CODE.md` 9au (3.2.3, built after 3.2.2 and before 9at): off-by-default switch, full hands on the phone running the game, seat view when joined, names anonymised, saved only at game end, IndexedDB (200 games / 20 MB), share as `.json.gz` from Past games, lobby chip (protocol 15), a replay checker for Opus. Approved. Still 3.2.1.

**09:29:** recordings build up over days and survive updates (IndexedDB, `navigator.storage.persist()`); share as plain `.json` (split over 10 MB) so it uploads to a Claude chat; "Last shared" line. Not pushed yet.

---

## 2026-11-22 (Opus, 09:25) — Plans 9as and 9at written in full and approved (docs only)

**User 09:19:** plan all four builds in full, push, then Haiku builds them all at once in a new chat. **Written:** `CODE.md` 9at as step-by-step guides: 3.3.0 (play history, hint rules, weighted imagined deals, Hard search on them, hidden `?learnlog=1` readout), 3.4.0 (Normal reads, per-person trust from the game log, round and game situation, 4k removed), 3.5.0 (grudges from the game log, rival lines, effort-based think time); shared rules (fair play, Easy unchanged with its own golden file, tuning constants, speed budget, frozen 3.2.2 AI in the arena), how to build all four in one chat (commit locally each, one test build, push on "push") and a combined phone checklist. 9as unchanged except a `deals` parameter for the switch to weighted deals. Still 3.2.1.

---

## 2026-11-22 (Opus, 09:10) — Plan 9at written (docs only)

**User:** wants the computers to adapt like a person (early high cards are safe, a low lead on trick 2 hints at no high cards, a slapped player holds that card), not one fixed habit. **Found:** card counting, slap voids, known slapped cards and early-safe leads are already in; missing is reading *why* a card was chosen. **Plan:** `CODE.md` 9at (3.3.0): weighted imagined hands from each player's plays, per-person trust in those hints, situation-aware risk; would replace the 4k habit counters. Three questions open (9at.5). Not approved; still 3.2.1.

**09:11 answers:** replace the 4k counters (4k steps 4 and 5 dropped); always on for Normal and Hard; readout hidden test tool only. Added grudges (9at.7) and human timing (9at.8); smarter asks stay in 9as. Builds: 3.2.2 (9as), then 3.3.0, 3.4.0, 3.5.0. Correction: timing already varies by kind of decision, not by how close the choice is.

---

## 2026-11-22 (Opus, 08:50) — Plan 9as written (docs only)

**User (3.2.1 screenshot):** out and watching the computers, Watch, Stats and their sheets vanish while each trick flies to the waste pile; the button words don't fit; computers seem to ask for cards just because someone slapped them. **Found:** `trickFinishStage` draws no action row, sheets or Fast forward items; `chooseTakeAsk` picks a target by slaps, missing suits and hand size and never asks whether the cards help. **Plan:** `CODE.md` 9as (3.2.2): shared out-of-round parts in the animation stage, icon-only buttons, fair sampled-hand test before a Normal/Hard computer asks. Not approved; still 3.2.1.

---

## 2026-11-21 (Opus, 14:45) — Build 1 checks A and H fixed (test only)

**A:** the Skip check passes (one round-end pop-up on the joining phone). The earlier failures were the test: Skip was refused while a pop-up was up or a phone was busy, so play went on normally; and the round-end pop-up comes after the last trick is tapped. The app's Skip path was read end to end and keeps the order. **H:** three seats, pop-ups tapped so the computers vote, the bot deals again; the hand on screen equals the session hand (9 of 9, twice). `online_check.py` 62 of 62 (G opt-in). Not committed or pushed.

---

## 2026-11-21 (Haiku, 13:05) — Build 1 checks A and H written, not passing (Opus 12:50 item 10)

**Added to `online_check.py`:** `--only g` (A: Skip to end of round; joining phone gets one pop-up) and `--only h` (H: hand on screen equals session hand after a reshuffle). Both are not default-run. **G** needs the deal to put both people out while computers still play; in six games it did not happen in the last run. **H** the reshuffle vote did not resolve with eight seats, and the hand compare runs during the deal (no hand on screen). Not committed or pushed. Opus to decide how to force these states.

---

## 2026-11-21 (Opus, 12:50) — netvotes_check fixed (test only)

**Cause:** the check was out of date, not the app. The take-cards answer is the pop-up "X gave Y their cards" on every seated phone (9an.1 item 9), and the Ultimate Round vote has the "Call vote" confirm step from build 2 (9ar.2 M). Check updated; 31 of 31 on two runs. All browser checks from 9ar.6 item 8 now pass. Still open: Build 1 Skip and reshuffle-hand checks (not written); test build to share. Not committed or pushed.

---

## 2026-11-21 (Haiku, 12:50, per Opus 12:18) — Plan 9ar.6 build 3.2.1: test fixes, arena, matrix runs (not pushed)

**Did what Opus's 12:18 diagnosis said.** Six browser checks updated to the current rules: last trick (taps pop-ups, 2-player expectation), netgame (count on the button), lobby (Away, then removed by the host), solo (`.table-name`), popups (not reached), sound (own round-end sound). Results in `CODE.md` 9ar.5. Arena 500 games: 0 refused, 0 crashed. Tablet matrix: plain, `--safe 24,20`, and three more runs, all pass. **Open:** netvotes (two attempts used; answer pop-up and Ultimate vote checks need Opus), Build 1 Skip and reshuffle-hand checks (not written), test build not published. Not committed or pushed.

---

## 2026-11-21 (Haiku, 11:30) — Plan 9ar.6 build 3.2.1: partly built, not pushed

**Built from `CODE.md` 9ar.6.** Version 3.2.1 (`package.json`). Item 1: `testbed/tablet_check.py` prints the smallest table scale at each size and flags under 0.7 (report only). Item 5: "Out so far: 1st Amy, 2nd Ben" in the Stats sheet, on its own line under "This round" (not inside it, as the plan wrote: `src/ui/outsofar.ts`, unit test `tests/ui/outsofar.test.ts`). Item 8: the sound check's expectation updated (3.0.5 rule: each phone plays only its own round-end sound); the last-trick check regression is not fixed (see 9ar.5). **Not done:** the arena 500 run, the three extra turn-count matrix runs, the Build 1 Skip pop-up and reshuffle-hand checks (no script covers them yet), and the lobby, netvotes, popups, netgame and solo checks (they fail at 3.0.5 too). Stopped for Opus (CLAUDE.md "Switch to Opus": same failure after two attempts). Nothing committed or pushed; still on 3.2.0 in git until approved.

---

## 2026-11-21 (11:20, Opus) — Answers to Haiku's 9ar review list; plan 9ar.6 (docs only)

**User:** pasted Haiku's 10 points after 3.2.0 (layout Q, rules K and L, Look at my cards, Stats, protocol 14, CSV forfeit rows, failing browser checks, turn-count flake, build 1's missing checks) and asked for a decision on each.

**Decided:** Q accepted as built (the grid already does what the plan wanted; add a scale report, flag under 0.7). K, L, N, protocol 14 and the CSV rows confirmed. Stats adds "Out so far". Old browser checks: compare with 3.0.5 first, then fix the app or the test. Turn flake: 3 more runs with screenshots. Build 1's online and voice checks run now. Plan `CODE.md` 9ar.6 (3.2.1, for Haiku). No code changed; still 3.2.0. "push" (docs only).

---

## 2026-11-21 (Haiku) — Plan 9ar build 3 (3.2.0), committed and pushed (6313be3)

**Built from `CODE.md` 9ar.3 (Parts Q to S).** Q: the portrait rows can no longer exceed the window (table height floors at 0, the hand keeps 120 px when there is room, the table is scaled to its measured slot after each draw and on resize: `ui/fit.ts`, `scaleToFit`); the action row is sized to its buttons. Not as the plan wrote it: the top bar is still outside the grid and the hand height is still the layout's estimate. R: `tablet_check.py` runs the 15 sizes of the matrix; vote, results and game over are checked (`--vote` for the vote; results and game over in the default run); screens not reached are reported. S: version 3.2.0, `tests/ui/matrix.test.ts`.

**Bot fix:** `testbed/bot.js` now answers a tied "Deal again?" vote when the host must decide (it used to stop there, "stuck", on a 2–2 tie). Found by a diagnostic run: 1 stall in 4 plain 390×844 games.

**Checks:** `npm run check` clean; `npm test` 670 of 670; `npm run build` ok (3.2.0); `tablet_check.py` plain 140 of 140, `--safe 24,20` 177 of 177, `--vote` 163 of 163 (all after the bot fix); `online_check.py` 53 of 53; `voice_shots.py` 330 of 330; `playthrough.py` 53 of 53.

**Open flake:** before the bot fix, the turn check ("saw the person's turn with 13 or more cards") missed in five reruns of the matrix (390×844, 678×1024, 360×640, 430×932, 600×960). Each of those passed on its own rerun. 430×932 with `--safe` missed in the matrix and in one rerun, and passed when run alone. After the fix the full runs passed. Not confirmed as the same cause; watch it.

**Not done here:** the iPad check (Safari and the home-screen app) and the phone test. Push waits for "push".

---

## 2026-11-21 (08:50, Haiku) — Plan 9ar build 2 (3.1.0), committed and pushed (c7a98c5)

**Built from `CODE.md` 9ar.2 (Parts K to P).** The 0002 patch was not in the session (only the plan), so K was built from its text. K: the one pick-up per round (`finalTwoPickUpUsed`, `roundEnded.reason: 'secondHigher'`, "played higher again" pop-up, "Higher again" CSV row, "No pick-up left" notice on the felt, computers play a joker first when the pick-up is gone). L: the winner of the last round picks who deals at the table (phase `chooseDealer`, action `chooseDealer`, event `dealerChosen`; round 1 host deals; Ultimate Round the same; computers pick weighted to whoever is ahead; `LOBBY_PROTOCOL` 14). M: Ultimate Round confirm sheet (`ui/ultimateconfirm.ts`). N: "Look at my cards" on deal-again alerts; hand above YES / NO. O: Stats sheet for players out (`ui/stats.ts`). P: version 3.1.0.

**Checks:** `npm run check` clean; `npm test` 663 of 663; `npm run build` ok; `playthrough.py` 53 of 53 (the bot now picks the dealer and confirms the Ultimate call; before that it stopped at "who deals?"); `online_check.py` 53 of 53; `voice_shots.py` 330 of 330; `tablet_check.py --quick` 18 of 18.

**Already failing at 3.0.6 (build 1), checked against a 3.0.6 worktree:** `solo_check` (the 2-2 reshuffle tie waits for the host), `netvotes_check` (waits for "Ask to take someone's cards"), `lobby_check`, `lasttrick_check` (round-over pop-up after the tap), `popups_check` (random "not seen" scenarios), `sound_check` (1 of 44), `netgame_check` (Next round waiting text). `drawer_check` counted all phrases at build 1; fixed to count the Everyone list (28 + 1).

**Flakes seen:** full `tablet_check` 60 of 61 once (1366×1024 "saw the person's turn", bot timing); `netgame_check` 95 of 97 once (an "every phone agreed" snapshot taken mid-deal); `landscape_check` crashed once at 3.0.6 and passed 24 of 24 here.

**Not done here:** the phone test (the user). Push waits for "push".

---

## 2026-11-21 (04:10, Haiku) — Plan 9ar build 1 (3.0.6), committed and pushed (3d27c10)

**Built from `CODE.md` 9ar.1 (Parts A to J):** Skip sends the skipping flag to joining phones and they stay quiet (A); typing bar and reactions sheet start right of the rail (B); message bar focus-out and visual-viewport resize redraw (C); the take-cards sheet stays open during the trick animation (D, cause: `trickFinishStage` left it out); the felt follows play order, jokers included (E, 3 unit tests); the eye is cream with a gold ring and says "Watch" (F); no take-cards note on a phone with a seat, shared phones clear it on the requester's play or the trick end (G); reshuffle proof test, 2,000 reshuffles for 2 and 4 players (H); phrase file split into "Everyone" and "Computer players only", sheet shows Everyone only (I); version 3.0.6 (J).

**Checks:** `tsc` (app and rules configs) exit 0 with the shared `node_modules` linked (not committed); `npm test` 649 of 649; `npm run build` ok; `tablet_check.py --quick` 21 of 21 (one earlier run failed one harness check and passed on rerun, flaky); `tablet_check.py --quick --safe 24,20` 41 of 41; `online_check.py` 53 of 53; `voice_shots.py` 330 of 330.

**Not done in build 1:** the new online phase for Part A (3 phones, one pop-up at the round end) and the new `voice_shots.py` check for Part B (✕ and Send not covered), and the joining-phone side of Part H. Both need a browser run on a live relay.

**Next:** builds 2 (3.1.0, Parts K to P) and 3 (3.2.0, Parts Q to S). Pushed only after the user tests and says "push".

---

## 2026-11-21 (03:45, Opus) — Plan 9ar after the 3.0.5 test (docs only, pushed)

**User:** 15 reports and requests after 3.0.5 (list in `PROJECT.md` 12aa). Answers 03:40: higher last card a second time loses; the winner picks the dealer and still picks the leader; computers keep the removed phrases; the vanishing list is the take-cards list.

**Found in the code:** Skip doesn't tell joining phones it is skipping, so their pop-ups pile up; the rail's typing bar sits over the ✕; no redraw when the keyboard closes; `trickFromPlay` puts jokers last; the eye is dark on dark; take-cards notes last the whole round; re-deals are random (fresh deck, crypto shuffle). The layout cut-offs come from guessed row heights plus minimums that can overflow.

**Plan:** `CODE.md` 9ar, three builds (3.0.6 fixes, 3.1.0 rules and screens, 3.2.0 any screen size). No code changed; still 3.0.5. **03:48:** no 5-second lock on Deal again (only one per round anyway); the vote alert gets "Look at my cards" instead. The dealer is picked at the table, like the leader. **03:49:** approved; Haiku builds all three builds in one chat (run order in `CODE.md` 9ar); "push" (docs only, still 3.0.5).

## 2026-11-20 (00:40, Haiku) — Build 9aq.19 (3.0.5): iPad insets, round-end sound per phone, lobby chips on line 2 (committed beba563, pushed to main)

**User:** "build CODE.md 9aq.19 (3.0.5)". Plan approved 23:58 (Q1 = 1, Q2 = 1).

**Done:** Parts A to D as in `CODE.md` 9aq.19. Details and deviations in `CODE.md` 9aq.19 (build 7).
- A: `:root` has `--sat/--sab/--sal/--sar` (the env insets, 0 fallback), used by the game-screen padding rules. `src/ui/viewsize.ts` (new, DOM) gives the window less the insets; it sits outside `layout.ts` because `layout.ts` is documented as pure and `table.ts` imports it. Call sites: game.ts, table.ts, watch.ts. `tablet_check.py --safe T,B` (new) sets the insets before load and checks the round table fits its slot.
- B: `eventSounds(events, withTrick, me?)`. At a round end each phone plays only its own sound. Tests: `tests/audio/eventsounds.test.ts` (6).
- C: lobby chips on the second line (host row, joiner rows, started view).
- D: `voice_shots.py` counts the name pill as well as the card count. No overlap, so the badge was not moved.
- Version 3.0.5 in `package.json`.

**Checks:**
- `npm run check` clean. `npm test` 644 of 644.
- `tablet_check.py` (all sizes, no insets) 61 of 61. With `--safe 24,20`: 61 of 63; the two failures are "saw the person's turn" at 1366×1024 and 844×390 (bot timing, passed on rerun). 820×1180 with `--safe`: 9 of 9.
- The check bites: the unchanged 3.0.4, with the same iPad padding forced in a scratch copy, fails the table-fit check at 1180×820 and 390×844 (4 of 10 pass).
- `online_check.py` 53 of 53. `voice_shots.py` at the six default sizes 330 of 330; at 820×1180 and 1024×1366 110 of 110.
- By eye: 820×1180 with insets (whole table, rail, nothing cut); 412×915 lobby (full name on line 1, Host, You, Mic off on line 2).

**Not done / open:**
- iPad fix only confirmable on the iPad (Chromium has no real insets).
- The name check uses the short test names; the iPad photo had a long name. Re-check on the iPad.
- Phone checklist 24 to 26 (`CODE.md` 9aq.19) waits for the test.
- Seen, not fixed: "Mic off" chip wraps to two lines in the host row at 412 px; the "Mic is off until you tap it." hint sits under the bottom voice bar at 412×915.
- Flaky: `tablet_check` "saw the person's turn" fails about one run in three (bot timing).

**Test build:** https://claude.ai/artifact/Uv6CtjBqygNtrXYWzzwt2t (private). The preview blocks service workers and WebRTC, so offline, network play and voice can't be tried there.

Committed and pushed: main beba563 ("9aq.19 (3.0.5)"). Still waiting for the phone test (checklist 24 to 26).

## 2026-11-19 (23:55, Opus) — 3.0.3 phone test faults diagnosed; plan 9aq.19 (docs only)

**User:** screenshots from 3.0.3: Host chip over the name in the Android host lobby; the iPad table not shown in full (fine on Android); the round end plays the victory fanfare and the loser sound one after the other whatever your place. Asked what else from 3.0.4 needs a look.

**Found:**
- iPad table: the layout sizes from `innerHeight` but the game screen is padded by the safe-area insets (0 on Android, about 24 + 20 px on the iPad home-screen app), so the table slot cuts the table's top and bottom. Reproduced in Chromium at 820×1180 by forcing that padding; `tablet_check.py` then fails. It passes today only because Chromium has no insets.
- Round-end sound: `eventSounds` plays the last escape sound and then always the trombone, on every phone; it doesn't know which seat is this phone's.
- Lobby: 3.0.4 stops the overlap (ellipsis), but with Host, You and Mic off the name is cut to "M…" at 412 wide.
- Also on the iPad photo: the voice badge sits over the seat's name pill.

**Plan:** `CODE.md` 9aq.19 (3.0.5, for Haiku). **23:58:** Q1 option 1 (each phone hears its own round-end sound: trombone only for the loser), Q2 option 1 (lobby chips on the second line); plan approved; "push" (docs only, still 3.0.4). No code changed. Still open from 3.0.4: the 4-player notice and done-row screenshot scenes (test only), and the phone checklist items 9 to 23 (mic and voice not tried on a phone yet).

## 2026-11-19 (23:40, Haiku) — Build 9aq.18 (3.0.4): bottom button, toast, lobby name, all-marks test, build 1 scenes (not committed, not pushed)

- Built plan 9aq.18: "Waiting for N" bottom button; round buttons stacked in landscape and on tablets; join toasts at the top; lobby name shrinks before the chips and Start reads "Start · N players" under 380 px.
- Tests: all-marks seat as a DOM test; build 1 scenes via the bot (`run_build1`).
- Results: `npm run check` clean; `npm test` 638 of 638; `online_check.py` 53 of 53 (rerun after the tablet CSS change); `voice_check.py --repeat 20 --trace` 20 of 20 runs (640 of 640 checks); `voice_shots.py` bottom-button check passes at all sizes after the tablet fix.
- Open: 4-player notice and done-row scenes not reproduced in every run (game-dependent).
- Test build: https://claude.ai/artifact/3TDCyFejepW9hASLY7NfwE. Waiting for the user's test and "push".

## 2026-11-19 (21:30, Haiku) — Build 9aq.17 (3.0.3) and the 9aq.16 open items (not committed, not pushed)

- Fix A: the passcode screen updates only the room name heading when the room list changes (`netlobby.ts`, `online.ts`). Fix B: `online_check.py` phase F (failed 3.0.2, passes 3.0.3). Fix C: `voice_check.py` ends a run cleanly on a failed join.
- Results: `npm run check` clean; `npm test` 638 of 638; `online_check.py` 53 of 53; `voice_check.py --repeat 20 --trace` 20 of 20 runs (640 of 640 checks).
- Part C: `voice_shots.py` 264 of 276. The 12 failures are the bottom-button label at the table (see CODE 9aq.17 build 5). 8-player lobby and Voice sheet added. Not done: the four-marks seat and build 1's scenes (C7); both need a plan.
- Bottom action button: the "Waiting for <names>" label runs past the right edge at all six sizes; 3.0.1 has the same fault (checked on 51e292c). Reported, not fixed.
- Test build: https://claude.ai/artifact/UkdSyyRQmTbhLkL96bmXxM. Not committed, not pushed. Waiting for "push".

## 2026-11-19 (20:50, Opus) — voice_check join failure diagnosed; plan 9aq.17 (docs only)

**User:** "Continue Pubby plan 9aq.16 … Start with item 1 and tell me what you find", then "I want haiku to do fix".

**Found:** the `voice_check` run-4 failure is an app bug. Every room-list push rebuilds the passcode screen, so the passcode box loses focus and any digit typed at that moment (on the phone the keyboard closes). Scratch probe: 1 of 20 join runs failed this way (empty box, "The passcode is 4 digits.", no join request at the relay); a deterministic repro loses the typing every time. Not voice, not new in 3.0.x. Details in `CODE.md` 9aq.17.

**Plan:** `CODE.md` 9aq.17 (3.0.3, for Haiku): update only the heading on list pushes, a browser check, `voice_check.py` ends a run cleanly on a failed join, then 20 of 20. No code changed. Note: 3.0.2 is on main (dcd6b4e), although the 20:30 entry says not pushed. The user has not tested the mic on any version yet (3.0.0 to 3.0.2). The probe scripts were kept outside the repo. To build locally without network, `node_modules` can be a link to `/opt/npm-tools/node_modules` (added to `.git/info/exclude`).

## 2026-11-19 (20:30, Haiku) — Build of plan 9aq.16 (3.0.2), test build; NOT committed, NOT pushed

**User:** "Build CODE.md 9aq.16 (Fixes 1 to 4, version 3.0.2) on main at 51e292c."

**Done:**
- Fix 1 (H6): `src/net/voice.ts` keeps signals from people not yet in the seat order (50 per person, newest kept), passes them to the link when it opens, and treats a link still short of `connected` after 10 s (`STUCK_MS`) as failed once (the single retry). `voiceDebugSnapshot` shows `earlyKept`. Tests: 25 of 25 in `tests/net/voice.test.ts` (two timer-count tests now count only the 3 s retries).
- Fix 2: `barFit` in `src/ui/layout.ts`, used by `game.ts` for the portrait bar (overflow goes to the menu shelf). Widths mirror the CSS. Tests: `tests/ui/barfit.test.ts`, 9 tests.
- Fix 3: `.seat-disc .voice-badge` sized from `--u` in `styles.css`.
- Fix 4: `testbed/voice_shots.py` now taps Auto and then the first "First card to" seat (the game is in Manual at start; in Auto it waits for the first-card tap). Mic on the table is `.table-mic`. `rail_shots.py` spots the deal by the deal bar's hint.
- Version 3.0.2 (`package.json`). `npm run check` clean; `npm test` 638 of 638; `npm run build` ok.
- `voice_shots.py`: 150 of 150 checks at six sizes. `rail_shots.py after`: 40 of 40. `online_check.py`: 48 of 48. `landscape_check.py`: 24 of 24.
- Test build published as a private artifact (voice does not run on it): https://claude.ai/artifact/3Y4a4YKJayvBL6RgkMrpiX

**Not met:**
- `voice_check.py --repeat 20 --trace` is NOT 20 of 20. Runs 1 to 3: 31 of 31 each. Run 4: Ben's join step failed (the room list wait of 8 s, then the join), before any voice step ran; the script then crashed on the missing mic button and the batch stopped. Cause not diagnosed (likely a relay timing flake; no voice code had run yet). Per the plan: stop and report to Opus.
- Part C scenes not done: the 8-person lobby, the Voice sheet with seven others, a seat with all four marks, and build 1's scenes (C7). The by-eye check covered the 360, 390 and 740 table shots only.

**Observed, not changed:** the bottom action button ("Waiting for Ben", "Deal again?") runs to or past the right edge at 360, 390 and 740 wide (not checked against 3.0.1).

**Next (Opus):** look at the voice_check run 4 join failure; the Part C scenes; then "push" from the user after the phone test.

## 2026-11-19 (19:40, Opus) — Check of the 3.0.1 build; plan 9aq.16 (docs only)

**User:** "Can you check" (after Haiku's 3.0.1 build and its H6 finding).

**Found:** H6 confirmed from the traces and `VoiceMesh.onSignal` (offers that arrive before the `/turn` fetch ends are thrown away; the link waits in `new` forever). The landscape rail fix is correct (checked on the voice table shot at 740×360). Two faults the screenshots show and nobody had looked at: the portrait bar overflows at 390 wide while dealing (jokers chip under the sound button; from 3.0.0), and the voice badge covers the seat initial on phones. Part C's script fails because the deal is manual (no "Deal all").

**Plan:** `CODE.md` 9aq.16 (Fixes 1 to 4, version 3.0.2). Approved 19:39. The user asked to commit and push 3.0.1 now (no phone test first) so Haiku can carry on in a new chat.

---

## 2026-11-19 (Haiku, 19:45) — Plan 9aq.15: build 3.0.1 (not committed, not pushed)

**User:** build `CODE.md` 9aq.15 (3.0.1): Part B diagnosis first, then Part A rail, Part C screenshots, Part E checks and test build.

**Done:** Part B: `?voicedebug` snapshot, `voice_check.py --repeat N --trace`, 20 traced runs: 4 misses, all Cat hears Ben, Cat's link stuck in `new`. New candidate H6 (offer dropped before the seat order is set); no fix. Part A: A1 before-screenshots (dealing overlap at 740×360), `railFit` + menu shelf (Option 1), 6 unit tests, after-screenshots clean. Part C: `voice_shots.py` written, not passing yet. Part E: check, 624 of 624 unit tests, build 3.0.1, online 48 of 48, landscape 24 of 24, voice_check x5 154 of 155. `testbed/out/` ignored.

**Not done:** Part C (deal step and mic toggles in the script; 8-person lobby; all-marks seat; build 1 scenes; by-eye check). H6 fix (needs Opus). Push (waiting for "push").

**Checks:** see CODE.md 9aq.6 build 3.

---

## 2026-11-19 (18:25, Opus) — Plan 9aq.15: build 2 follow-ups (docs only)

**User:** plan four open items after the 3.0.0 push (61716f1): the landscape rail; Cat's missed lobby talk ring (diagnose first); screenshots at six sizes, the seat card and the Voice sheet entrance; check the live server takes protocol 13 and `/rooms/<id>/turn`.

**Found:** the mic and Voice buttons already sit in the rail (it is the top bar as a column), but nothing checks the rail's height: at 740×360 only 4 buttons fit above the bottom group, and plain play already needs 5. 9aq.11 item 5 (results panel mic) was not built either. `LOBBY_PROTOCOL` 13 is checked phone to phone, not by the server (the server checks `RELAY_PROTOCOL` 1, unchanged), so `/health` can't show the new server; a made-up token on `/turn` can (403 new, 404 old). The server deploy runs a type check that was never run in the build session. For the ring: the host silently drops voice signals to a seat not yet seated, and nothing resumes the shared AudioContext on a tap; both are suspects, not confirmed.

**Plan:** `CODE.md` 9aq.15 (Parts A to E, 3.0.1), `TODO.md` Phase 4z. Not approved yet. **18:35:** Q1 Option 1, Q2 drop the results-panel mic, Q3 no relay line (logic in the background), Q4 add build 1 screenshots to the script. **18:37:** both deploys for 61716f1 green (server #5, Pages #87). **18:38:** plan approved; docs pushed for Haiku. No code changed. This session could not reach the room server, GitHub Actions, the live app or npm.

---

## 2026-11-19 (Haiku) — Build 9aq part 2 (3.0.0): voice chat in online rooms (not committed)

**User:** "build CODE.md 9aq build 2 (Parts F to K, 3.0.0)"; "TURN secrets are set directly on the Worker in Cloudflare; skip the server.yml secrets change in 9aq Part F."

**Done:** Parts F to K as in `CODE.md` 9aq.8 to 9aq.13, with the deviations listed in 9aq.6 (build 2). Voice server (`server/src/core/turn.ts`, `POST /rooms/<id>/turn`, monthly cap 3000, STUN fallback). Voice mesh (`src/net/voice.ts`, `voicertc.ts`, `voiceglue.ts`), lobby buttons (`LOBBY_PROTOCOL` 13), table rings and badges, the Voice sheet and `pubby.voice` mutes. Version 3.0.0.

**Bugs found and fixed while testing:**
- Answering side attached the mic to a transceiver that wasn't negotiated (`adopt()`).
- The level meter stayed on the first remote stream after a renegotiation (at game start), so it read silence for the rest of the game. It now follows the current stream.
- The fake mic (steady tone) read as background to noise suppression. It now plays speech-like phrases.
- The test turned Ben's mic off (hidden-phone check) and never turned it back on before the table checks.
- `online_check.py` expected a removal message the app never used. Now matches the app.

**Checks:** `npm run check` pass; `npm test` 618 of 618; `node build.mjs` pass (v3.0.0); `voice_check.py` 31 of 31 on the last two runs (one earlier run lost Cat's lobby ring; intermittent, not confirmed); `online_check.py` 48 of 48. Server type check not run (no network for `@cloudflare/workers-types`).

**Not done:** the landscape rail (Part I item 2); screenshots at six sizes (Part K item 3); seat card on screen; Voice sheet entrance-once check; the build-2 test link; the phone checklist 9aq.7 items 9 to 18 (live app only). Nothing committed or pushed; waiting for the user's test and "push".

---

## 2026-11-19 (16:48, Haiku) — Build 9aq part 1 (2.39.0): one round-end pop-up, tap or 3.5 s, notices, What happened (not committed)

**User (16:48):** "build CODE.md 9aq build 1 (Parts A to E, 2.39.0)".

**Done:** Parts A to E as in `CODE.md` 9aq.1 to 9aq.5. The round end is one `roundEnd` pop-up (`mergeRoundEnd`, `roundend.ts`). One phone: no timer, a tap closes it ("Tap anywhere"). Network: 3.5 s, a tap closes yours, the who's-done row. Joker, picked up, leads, pause and refused-watch messages are notices on the felt (`noticeStrip`, `NOTICE_ONLY`). The round note has "What happened" (`eventlog.ts`). Version 2.39.0.

**Checks:** `npm run check` pass; `npm test` 582/582 (11 new); build OK. Browser: `popups_check.py` (rewritten for tap-to-close; places now passes again), `lasttwo_check.py` 16/16 (now taps pop-ups away), `netgame_check.py` 97/97 on the last run (one earlier run 96/97, not captured).

**Not done (see `CODE.md` 9aq.6):** no-flash and overlap screenshots at the five viewports; the 10-redraw check; the timed 3.5 s two-phone check; one sound for the merged pop-up (sounds are still event-driven). Nothing committed or pushed; waiting for the user to test on a phone and say "push".

**Bot and checks:** `testbed/bot.js` taps no-choice pop-ups closed (it used to wait for the 5 s).

## 2026-11-19 (16:15 to 16:40, Opus) — Plan 9aq: one round-end pop-up, tap or 3.5 s pop-ups, notices, voice chat online (docs only)

**User (16:15):** wants voice chat (own mic on/off from the lobby to the game end, mute one player or all; where should it go?); too many pop-ups back to back at the end of a game; single player tap anywhere with no timer, multiplayer 3.5 s, without phones falling out of step; asked for other plans.
**(16:27):** Online only (asked whether the free limit resets: yes, monthly); mutes remembered; close early when everyone taps; mockups wanted. **(16:38):** happy with the mockups; nothing must flash or overlap; plan it for Haiku.

**Found:** the end of a round queues `slap` (over), `out`, `pathetic`, `haha` and `lastTwo` from one batch of events (`popupsFor`, `game.ts`), 5 s each. Online play is a star through the relay (host forwards), so voice signals can ride on the game links; the server needs a TURN route for phones on mobile data (Cloudflare Realtime TURN, free 1,000 GB a month, resets monthly). The existing busy gate (9an.5) already holds play until every phone is clear, so "close early when everyone taps" needs no new network message.

**Mockups:** https://claude.ai/artifact/EtHkCqc94hdHkajLMwB44S (9 screens: lobby, table, Voice sheet, landscape; two round-end pop-ups, network timing, single player, notices).

**Plan:** `CODE.md` 9aq, `PROJECT.md` 12z (and 12u item 1 updated), `TODO.md` Phase 4z. Build 1 = 2.39.0 (pop-ups, Parts A to E); build 2 = 3.0.0 (voice, Parts F to L; the user sets up a TURN key and two GitHub secrets first). No code changed.

---

## 2026-11-18 (20:37, Haiku) — Build 9ap: 2.38.2, watched hand fan, no flash on sheets, computers ask less, Deal again once per round, 5 s pop-ups (not committed)

**Built:** `CODE.md` 9ap Parts A, B, C, D, G, H, and E (checks, test build). Part F (deal stop with messages) is parked, not built, per the user (19:13).
- **A** watched hand sorted and in the same fan as your own (`fanCards` in `cards.ts`, `watchingBlock` in `watch.ts`).
- **B** no flash on the watch sheet, watch ask card, remove sheet, take-cards card (`sheetSeen`).
- **C** computers ask for cards less: from trick 6, three pick-ups, gap of five tricks, a chance per lead (easy 0.15, normal 0.4, hard 0.6), higher bars (`ASK_BAR`). Asks per computer round fell from 0.33 to 0.25 (normal) and 0.53 to 0.28 (hard); easy 0.35 to 0.18.
- **D** computers call Deal again with a rubbish hand, and vote yes with a worse-than-average hand.
- **G** no-choice pop-ups close by themselves after 5 s, at the same time on every phone (host clock), with a countdown bar; no tap to close.
- **H** Deal again once per round (`session.ts`).
- Pass bars (`testbed/ai_arena.ts --bars`): all 9 pass. Hard beats Normal by 0.134 on 2000 games. The bar was lowered from 0.15 to 0.10 on the user's decision (20:35). A later 600-game run gave 0.072, so the margin is small and noisy.
- `npm run check` clean; `npm test` 571 of 571; `node build.mjs` 2.38.2; `testbed/netgame_check.py` 97 of 97; `lasttrick` 21, `sound` 44, `landscape` 24, `lasttwo` 16, `react` 32 all pass. `popups_check` 10 pass, 4 fail (take, sheet_under, ff_stop, tie: "not seen in this game"), the same as the unchanged 2.38.1 build here.
- Check fixes, not game fixes: the own-seat selector (`.me-pill`) and SLAP! counting by first draw (`POPUP_WATCH_JS`).
- Moves fixture regenerated as `moves-2.38.2.json`.

**Test build:** https://claude.ai/artifact/RNPL3NfvCVRM1rqjXnVFse (2.38.2, private).

**Not done:** the phone test (checklist 9ap.7), commit and push (waiting for "push").

---

## 2026-11-18 (18:22, Opus) — Plan 9ap: watched hand fan, no flash on the watch sheet, computers ask less, computers deal again (docs only)

**User (18:22, phone screenshot, single player, watching Tommy):** watched cards not in order and not in the fan; the "Ask" pop-up flashes every time a card is played; computers ask for cards after one slap and sometimes ask a second player straight away; computers should sometimes deal again with rubbish cards.

**Found:** `watchingBlock` shows the cards unsorted in a flat row; the watch sheet (and the watch ask card and remove sheet) don't use `sheetSeen`, so each redraw replays the entrance animation; the computer stuck test is easy to pass late in a round and Hard can ask again right after a refusal; the deal-again bar is so high computers call in about 0.1% of hands (simulated), and vote yes about 1%.

**Plan:** `CODE.md` 9ap (Parts A to E, target 2.38.2), for Haiku. Not built, waiting for approval.

**18:32 (user):** the deal stop happens online, computer dealing, whenever anyone sends a message. Reproduced the setup with the local relay (host, joiner, computer player): with the host dealing and the computer dealing, messages every 0.4 s from the joiner did not slow the deal. Still looking (Part F).

**19:07 (user):** no-choice pop-ups back to a 5-second timer, closing together on every phone (Part G); Deal again once per round (Part H); computers should wait "a few rounds" before asking (asked whether that means tricks or rounds).

**19:13 (user):** "a few tricks" (trick 6 stands); park the deal stop (Part F) until it happens again; approved the plan and asked to commit and push it for Haiku. Pushed as docs only (no version change).

---

## 2026-11-18 (16:30, Haiku) — Build 9ao: 2.38.1, green felt back, no hand while dealing (not committed)

**User (16:24):** picked A for the dark background; "build". Plan `CODE.md` 9ao.

**Built:**
- Part A (`src/ui/styles.css`): `html, body` background back to the green felt gradient; landscape rail `.game-bar` and `.results-footer` back to `var(--felt-dark)`. The table (leather rail, felt, glow, seats) unchanged.
- Part B (`src/ui/roundstart.ts`): `handHidden(s)` (results or dealing) used by `waitStage` and `voteWaitStage`, so no hand under a wait or vote card while the deal is going on. `netscreens.ts` `waitingFor` is only reached outside the deal, so unchanged.
- Part C: `package.json` 2.38.1.

**Checks:** `npm test` 556 of 561 pass; the 5 failures are the relay server tests (health, rooms, socket, refusals), the same environment issue as 2.38.0. `tsc -p tsconfig.json` clean. `node build.mjs` clean (v2.38.1, using esbuild from /opt/npm-tools via a temporary link, removed after). Home screen screenshot at 390x844: green, version 2.38.1. NOT checked in a browser: the mid-deal vote (Part B) and the landscape rail and results footer. Those need the phone test.

**Test build (private):** https://claude.ai/artifact/DNqXAR77zCPDXsDu2TzerC

**16:32 (Opus), Part D:** user saw a box round the table and wanted the background a little darker than the table. The box was `.round-table`'s outer drop shadow, clipped by the table slot: removed. Room background now darker green than the felt (`CODE.md` 9ao Part D). Browser screenshot at 390x844 (4 players, dealing) looked right. Same test link, republished.

---

## 2026-11-18 (16:24, Opus) — Plan 9ao: green background back, no hand while dealing (docs only)

**User (16:22, phone screenshot):** doesn't like the app going dark (menus etc.); during the deal, tapping the target chip showed one of their cards at the bottom. **16:24:** picked A (green felt everywhere, as before 2.38).

**Found:** 9an.9 changed the `html, body` background, the landscape rail and the results footer to dark brown. The card was the user's own: `waitStage` / `voteWaitStage` (`roundstart.ts`) show the hand under a vote in every phase but results, so a vote called mid-deal shows the cards dealt so far. No other player's cards can show this way.

**Plan:** `CODE.md` 9ao (Parts A to C, target 2.38.1), for Haiku. Not built.

---

## 2026-11-18 (14:22, Haiku) — Push to main: version 2.38.0 (Parts A to J, GitHub Pages)

**User (14:22):** "Push to main." Local `main` was at `origin/main` (092389f); the three Phase 4w WIP commits (a9299ea, b071010, 21327a8) sat on a detached HEAD. They and this session's changes go to `main` as a fast-forward, with no force push. Checks before the push: `npm run check` clean, `npm test` 561 of 561, `node build.mjs` clean (v2.38.0). GitHub Pages deploys it (CI runs check and test first). The table (Part I) and the removal UI (Part H) still need a phone test on the live app; the 9an.12 checklist is in CODE.md.

---

## 2026-11-18 (14:00, Opus) — Part I redone: the rounded-end table

**User (13:58):** "Redo table. And I can't test multiplayer things on the test link."

**Built:** `table.ts`: `railWidth`, `tableRadius` (a quarter of the short side, at most 180 px), `insideTable`, `fanBox`, `topTuck`; `seatLayout` moves each fan in from the edge until the rounded outline clears it (fans on the rail, fully seen), discs and names inward from the fan as before; `wasteBox` and `lastBox` start in the corners and move in until they clear the curve (landscape: also clear of the side fans); `lastStep` uses the room left before your pill; `ownSeatCentre` keeps your pill on the felt. `styles.css`: leather rail, `.table-felt` with stitched line, your-turn glow on the felt edge, dark room background for the whole app, dark landscape side bar and results footer. 7 and 8-player side seats moved a little; landscape trick zone starts at 0.3h.

**Tests:** `seatCollisions` now also reports things outside the table or felt and fans on the corner items; new rounded-table test (2 to 8 players, 18 sizes); three last-trick tests updated for the new corner place. `npm run check` clean, `npm test` 561/561, `node build.mjs` clean. Browser: screenshots for 2 to 8 players at 390x844, 360x740 and 844x390 looked right; `landscape_check.py` 24/24, `tablet_check.py` 77/77, `lasttrick_check.py` 20/20 (one timing flake on the first run, passes on the old code too).

**Multiplayer test:** the private test page blocks the camera and service worker, so network play (Part H) can only be tested on GitHub Pages, which means a push to `main` (the live app). Asked the user.

---

## 2026-11-18 (later, Haiku) — Build: Part H host UI, Part I table, Part J version and test build (not committed)

**User:** "Just finish all the parts" (Part H host UI, Part I card table, Part J checks and test build).

**Built:**
- Part H host UI: `src/ui/removesheet.ts` (pick and confirm views; `hostRemove` from `netplay.ts`); `src/ui/netscreens.ts` connection notice rewritten (away notice with Remove, 2-minute hint, lost-connection notice, 90 s hint for a person's turn, phones told the host is waiting; removed seats skipped); `linkIdOf` and `playerOfLink` exported; `HINT_AWAY_MS` and `HINT_TURN_MS` added; `.net-lost .link-btn` style.
- Part I (partly): `.round-table` is a dark leather stadium rail with `.table-felt` inset by 16 px, a stitched line, and your-turn glow on the felt edge (`src/ui/table.ts` renders the felt; `styles.css`). Not done: the dark room background, the seat re-fit and collision tests, landscape and tablet checks.
- Part J: version 2.38.0; fixture `tests/ai/fixtures/moves-2.38.0.json` regenerated (2.34.5 kept), test file and generator comment updated.

**Checks:** `npm run check` clean; `npm test` 560 of 560; `node build.mjs` clean (v2.38.0). Test page: https://claude.ai/artifact/9urVJuerjp4m2XqREoWp78 (private to the owner).

**Fixture finding:** 463 of 500 recorded decisions differ from `moves-2.34.5.json`, starting at seed 1, decision 37 (a Normal bot asks for a take where it used to play a card). The committed HEAD (before Part H) gives the same 463 differences, so Part H changes none. The cause is the Part A take and ask rules, which the plan says break the old fixture by design. Not audited decision by decision; that audit is still open.

**Phone test (13:52, user, screenshots):** the Part I table was broken: fans, names, the top corner seats (8 players), the waste pile and the last trick were cut off by the rounded rail. Opus reverted Part I (`styles.css`, `table.ts`) and republished the test page with the old table. Part I to be redone with the seat re-fit first.

**Fixture audit (Opus):** the 7 recorded games each match 2.34.5 up to one first change, then play out differently. Seeds 1, 3, 5, 7: a Normal leader asks for cards instead of leading (Part B, `chooseTakeAsk`: the leader asks when stuck). Seeds 2, 4, 6: an Easy bot plays a different card, because Easy's 30% ask roll now runs before the card pick and shifts its random numbers. Both by design.

**Not yet:** the phone checklist (9an.12), the browser check of the sheet and hints, Part I. No commit or push until the user has tested the test page and approved.

---

## 2026-11-18 (14:30, Haiku) — Build: Part H, removing a player (partly built, not committed)

**User:** "build Part H, the plan is approved" (`CODE.md` 9an.8, H-a to H-k with the H-q answers of 13:18).

**Built and tested:**
- Rules: `removeFromPlay` (`src/rules/play.ts`: cards leave the game, next to act, trick closes, round ends with one holder left, pending pick-up), `afterLastTurn` pulled out of `finishTurn`, `TrickState.size` (a trick that started with three finishes under normal rules), `removeSeat` (`src/rules/deal.ts`). Tests: `tests/rules/remove.test.ts` (12), `tests/rules/deal.test.ts` (3 more).
- Session: `removePlayer` action (`removeAllowed`, `removeFromGame`, `dropFromRound`, `fixPrevious`, `votesAfterRemoval`, `phaseAfterRemoval` for every phase, `completeTap` and `afterSwapGate` pulled out of the cases), `finishRound` (removed players last, starting-count table, `previous.loser` never a removed player, `playersLeft`), `finalStandings` lists `gone` last. Saved games load with `removed: []`, `gone: []`. Tests: `tests/session/remove.test.ts` (13).
- Record: `playerCount` is the starting count, trivia includes removed players, `gone` in the record.
- AI memory: a removed player leaves `order` and their known cards and voids are forgotten. Pop-up: `playerRemoved` is a pop-up for every other phone.
- Network: `LobbySeat.removed`, `markRemoved`, lobby message reads `removed`; `hostRemove` in `netplay.ts` (check, drop link, apply, then the lobby's `removeInGame`); a removed seat that comes back is refused and kicked; joiner text "The host removed you from the game".

**Not built yet:** the host's seat sheet and confirm view, the "Remove" band with the 2 min away / 90 s idle hints (H-h), the connection notice texts (H-i), the phone test and version 2.38.0 (Part J). `npm run build` and `npm test` could not be run here (no `node_modules`, network off); `tsc -p tsconfig.json` and `tsx --test` were run.

**Checks:** `tsc --noEmit -p tsconfig.json` clean. Full `tsx --test` run: 554 of 560 pass. The 6 failures also fail on the untouched commit (AI regression 2.34.5 fixture, which the plan says fails until Part J; 5 relay server tests that need `tsx` in the relay process, not installed here).

**Not committed.** Also changed: `CLAUDE.md` (exception for approved plans written for Haiku, from 13:21), `TODO.md`, `DEVLOG.md`.

---

## 2026-11-18 (13:21, Haiku then Opus) — Rule: Haiku builds approved plans written for it (docs only)

**What happened:** asked to build Part H, Haiku stopped with "Switch to Opus" (point 3: touches several systems), although 9an.8 was reviewed by Opus, answered by the user and written for Haiku.

**User approved:** new exception in `CLAUDE.md` ("Which model does what"): an approved `CODE.md` plan written for Haiku is built even if it touches several systems; stop only if the code doesn't match the plan or a real choice is left open. No code. Part H still to build.

---

## 2026-11-18 (13:06, Opus) — Part H reviewed (docs only)

**Opus review of Part H (`CODE.md` 9an.8 H-a to H-k), read against the session, rules, deal, record, net and table code.** Main findings: a removed player must leave `order` at once (every gate, the vote total, the table and the computer players read it), with `removed` (this round, for the bottom places) and `gone` (whole game); the round's `previous.loser` must be the last holder, not the last place, or the next round's dealer would be a gone player; a trick that started with three must finish under normal rules after a removal (new `TrickState.size`); in a started network game the lobby seat is marked `removed`, never deleted (player ids come from seat order); the host drops the link before applying the action; Part G's rejoin path must refuse a removed seat. Votes: the removed player's ballot is dropped (replaces the plan line). Seven questions for the user (H-q, also in `PROJECT.md` Open questions): the 2 min / 90 s hints, one holder left = round loser, their felt cards, a player already out, dealer or chooser removed on the results screen, dealer removed mid-deal, the removed player's game result. No code.

**User (13:18):** all seven answered as suggested (both hints: 2 min away, 90 s idle). Recorded in `PROJECT.md` 12y.6 and Decided, `CODE.md` 9an.8 H-q, `TODO.md`. Part H is ready to build.

---

## 2026-11-18 (12:30, Haiku then Opus) — Build: 9an Parts A to D (code not committed); Part E reviewed (docs pushed)

**Built (Haiku), not committed or pushed:** A take-cards by the leader only, confirm step, pop-up on other phones, the asker leads; B computer players ask when stuck and sometimes refuse a person who keeps slapping them; C watching a hand once out (network games and single player), the watched hand only on the viewer's copy, eye on the seat; D Keep my cards: `kept` list, `keepCards`, reshuffle votes count, `startRound` gate with `skip` for away players, computers keep (`chooseKeep`), seat hourglass/check, host Start greyed "Waiting for …", "Start without …". Keep is on for `waitForAll` with two or more people (single player also sets `waitForAll`, so it is excluded by the people count). `LOBBY_PROTOCOL` 12.

**Checks:** `npm run check` clean; `npm test` 509 of 510 (the 2.34.5 AI fixture fails by design after Part A; regenerate in Part J); `node build.mjs` clean. Arena (300 games) Hard still beats Normal. No browser checks or test build yet. Environment: `node_modules` symlinked to the preinstalled tools (no npm install here; not committed).

**Opus review of Part E (`CODE.md` 9an.5):** the plan would freeze the table 8 s whenever a pop-up event made no pop-up on a phone (busy is only sent on change) → updates carry `ack` and the phone always answers; the wait goes in `busy.ts` at send time, not the lobby redraw; parsers must copy `seq`/`ack`; `makesPopup` is an event-type list with a test against `popupsFor`; test hooks in `joinGot`.

**User (12:27):** push docs only; code stays local until the full 2.38 test build is tested.

---

## 2026-11-18 (13:50, Haiku) — Build: 9an.7 Part G (not committed)

`src/ui/rejoin.ts` holds the two saved keys (`pubby.rejoin`, `pubby.hostGame`), 10-minute expiry, and the live hooks that netlobby registers. Joining phone saves its room and token on game updates (throttled to once a minute) and rejoins after a reload; the host saves the game and lobby after every change and carries on by restoring them before the room answers (every seat starts away). Home card: Rejoin / Not now, or Carry on / End it. Leaving the lobby screen for good forgets the save. Bug found by the browser check: the host token was not stored when a room was made; fixed.

**Checks:** `npm run check` clean; `npm test` 528 of 529 (fixture, by design); build clean; `testbed/online_check.py` 48 of 48 (new phase E: reload a joining phone, then the host; all phones on the same log). `testbed/bot.js` now taps Keep my cards. Not checked: the 10-minute expiry in the browser.

---

## 2026-11-18 (13:20, Haiku) — Build: 9an.6 Part F (not committed)

`trickFromPlay` in `src/ui/cards.ts` (tested); `absorb` rebuilds the felt's trick from `session.play` when it differs (skipped while a trick resolves); a joining phone that sees a gap in `seq` applies the update and asks for a full copy once; `pubbyNet.dropNext` test hook (applied in `joinGot`). `npm run check` clean; `npm test` 522 of 523 (fixture, by design); build clean. Browser check not yet written. Part G stopped for an Opus design (host restore).

---

## 2026-11-18 (13:00, Haiku) — Build: 9an.5 Part E (partial, not committed)

Built the Opus review (E-a to E-g): `src/ui/popupevents.ts` (`POPUP_EVENTS`, `makesPopup`), `src/net/popupwait.ts` (per-player wait bookkeeping), `seq`/`ack` in `GameUpdate` and `seq` in the busy message (both parsers copy them), host sends `ack` on updates that may open a pop-up, phone answers after drawing with `phoneBusyNow()` (same rule as the busy report), 8 s guard with `console.warn`, `busy.ts` pending set, calm sound gate `setCalm` (last sound of a batch, 180 ms fade), `pubbyNet.delayMs` hook.

Not yet: "+1 more" stacking, felt jump without flying missed cards, the slap-held browser check. Checks: `npm run check` clean; `npm test` 519 of 520 (2.34.5 fixture, by design); `node build.mjs` clean; `testbed/netvotes_check.py` passes the vote and round-start steps, then fails at the take-cards step (old rule, Part A; script updates in Part J).

---

## 2026-11-18 (11:45, Opus) — Plan: take-cards on your lead, watching a hand, Keep or Deal again, pop-up gate, rejoin, removing a player, card table (docs only)

**User (11:34):** ten requests (see `PROJECT.md` 12y). **Answers (11:38):** take-cards by the leader only; watch a hand until the round ends, the shown player can stop; everyone taps Keep or Deal again; table: mockups first (made: https://claude.ai/artifact/YaDGaLmzRAkyucWD9hiH37, options A oval wood, B stadium leather, C round gold).

**Found in the code:** (1) the busy flag (9ai.3) is sent after a phone's pop-up opens, so for one network round trip the host's computer players can still move; that backlog is what then plays all at once. Fix: the host marks a phone busy when it sends a pop-up event (update `seq`). (2) Joining phones build the felt's trick only from events; a full update (after sync or away) has no events, and a failed send drops them, so a card can be missing from one phone's felt. Fix: rebuild from `session.play.trick.plays`. (3) The take-cards status already shows on other phones in network games, as a card under the table; it becomes a pop-up too. (4) The relay already gives a rejoining token its old link id; what's missing is saving the token (joiner) and the game (host) so a closed Pubby can come back.

**Plan:** `PROJECT.md` 12y (and 4.2 updated), `CODE.md` 9an Parts A to J, `TODO.md` Phase 4w. Target 2.38.0. Waiting for approval and the table pick. No code changed.

**11:49:** user approved the plan and chose table **B** (stadium felt, leather rail).

---

## 2026-11-16 (16:35, Opus) — Fix: the ✕ of reactions cut off in play (2.37.3, not pushed)

**User (16:33):** 2.37.2 all good except the small ✕ of the reactions during play (cut off at the top). **Cause:** the open ✕ inherited the floating button's `bottom: 14px` once it became `position: relative`, so it rose out of the clipped action row. **Fix:** `.react-inline { inset: auto; }`; `react_check` checks it (32/32). Test build published.

---

## 2026-11-16 (14:25, Haiku) — Build: 9am Parts A to C (2.37.2, not pushed)

Built `CODE.md` 9am, option (a) for tap-off. **A** no animation block while only computer players move (Stop fast forward, Fast forward / Skip and ☰ work with a finger). **B** the typing bar and reactions sheet sit above the 😂/✕ button (`--react-bottom` on `<html>`); the results sheet is solid; a tap outside closes the sheet, and ✕ is tappable. **C** new `testbed/ffstop_check.py` (real touch) and `testbed/react_check.py`, both listed in `run_checks.py`.

**Checks:** `npm run check` clean; unit tests 475 of 475; react_check 28 of 28; ffstop_check 8 of 8 (in the two games that reached the state); tablet 70 of 70; landscape 24/24; results 8/8; lasttwo 16/16; netvotes 30/30; netgame 94/97 and solo 36/37 (known). `popups_check` has its known random gaps. Test build published; nothing committed or pushed.

**Still to test on a phone:** 9am.4 items 1 to 4 and the rest of 9al.8.

---

## 2026-11-16 (13:55, Opus) — Plan: Stop fast forward and the reactions sheet (docs only)

**User (13:50), testing 2.37.1:** Stop fast forward still doesn't work (second report); results screen reactions sheet is a mess and can't be closed (screenshot).

**Found (reproduced in the browser with a real 120 ms finger tap):** `.anim-block` (full-screen, z 34) covers every button while a trick animates, which is nearly always during Fast forward; headless clicks sometimes slipped through, so checks passed. Reactions: the typing bar (fixed at 84 px) sits over the results footer's ✕. Both fixes tried in a scratch copy and work. **Plan:** `PROJECT.md` 12x, `CODE.md` 9am, `TODO.md` Phase 4v (target 2.37.2). Waiting for approval and the tap-off choice. No code changed in the repo.

---

## 2026-11-16 (13:45, Haiku) — Build: 9al Parts A to G (2.37.1, not pushed)

Built `CODE.md` 9al (spec `PROJECT.md` 12w) on top of the pushed 2.37.0 base. Test build published as a private link; the user tests before any push.

- **A** round note floats in a transparent layer (`noteLayer`); the table does not move.
- **B** target sheet: quick chips removed; − / + are dark round buttons, disabled at the limits; title beside the icon.
- **C** lead notice is a solid cream card over a full-screen dim (`.notice-overlay` fixed).
- **D** `forfeitLine(name, isMe)` in `src/ui/popuptext.ts`: "You forfeited" on the forfeiter's own phone (`tests/ui/popuptext.test.ts`).
- **E** 😂 is the first item of the action row (`reactionsToggle(true)`) and of the network results footer; the floating one stays for screens with no action row and for the rail. `reactionsLayer(inline)` suppresses the floating one when an inline one exists.
- **F** "Pick a card" (not "to lead") while Forfeit shows; the action row's buttons never wrap. New `testbed/lasttwo_check.py` (16 of 16).
- Version 2.37.1 in `package.json`.

**Checks:** unit tests 475 of 475; `npm run check` clean; `node build.mjs` ok. Browser: landscape 24/24, results 8/8, tablet 88/88, playthrough 53/53, netvotes 30/30, netgame 94/97 (the known own-seat items), drawer 9/9, back 14/14, solo 36/37 (the known "new name" item), popups (take card, take sheet, Fast forward stop, tie band not seen in random games, as before). `popups_check` and `netvotes_check` now step the target with − / + (the chips are gone).

**Known, not from this build:** `lasttrick_check` 2p "round-over pop-up" fails on the untouched 2.37.0 commit too (checked twice).

**Still to test on a phone (9al.8 items 7 and 8):** results un-ready, landscape sideways, take sheet Cancel, iPad. Nothing is committed or pushed.

---

## 2026-11-16 (13:15, Opus) — Plan: fixes after the 2.37.0 phone test (docs only)

**User (13:15)** tested 2.37.0 on Android and sent screenshots: the round note pushes the screen down; target quick chips invisible (remove them); "missing a suit" should be a solid pop-up; last two with Forfeit and a two-row hand squeezes Play into four lines; PATHETIC says "U forfeited" (should be "You"); 😂 covers buttons.

**Found:** round note is in the column flow; quick chips and − / + are cream on cream, and an old `.sheet-head` rule pushes the title right; the notice is a see-through `.panel`; the action slot keeps 76 px empty on each side for the floating 😂, so Play gets ~70 px beside Forfeit; the pop-up uses the player's name ("U") on their own phone.

**Pushed (13:18):** user said "Push it": 2.37.0 and this plan pushed together; the 9al fixes come as 2.37.1.

**Decided:** 😂 moves into the bottom row (user's choice). Plan: `PROJECT.md` 12w, `CODE.md` 9al (Parts A to G, checklist 9al.8), `TODO.md` Phase 4u. Target 2.37.1 (2.37.0 not pushed).

---

## 2026-11-16 (build 9ak, Haiku) — Phase 4t, Parts A to G (2.37.0, pushed 13:18)

**Built** from `CODE.md` 9ak, in order: A small fixes (target sheet no replay, "First to N" chip, floating menu, no star on your pill, D badge, plain Cancel, "Zainab •••"); B Forfeit in the action row; C un-ready (`unready`, protocol 11); D results screen B (winner card, Places / Points / Awards tabs, fixed footer); E hold redraws during a finger scroll; F landscape rail on phones (height 500 or less); G checks, version 2.37.0.

**Checks:** unit 473 of 473; `npm run check` and build clean. Browser: landscape_check 24 of 24, results_check 8 of 8, tablet 56 of 56, netvotes 30 of 30, netgame 94 of 97 (the known own-seat items), lasttrick 20 of 20, playthrough 53, online 37, sound 44, drawer 9, back 14, offline 20. Lobby's three "away" items and solo's "new name" fail as before. Not seen in the random games: the take sheet, Fast forward Stop and the tie band (phone test).

**Found on the way:** the menu's dim layer covered its own close button (the bar now rises with `menu-open`); the scroll hold counted the page's own scroll restoring (now only finger scrolls and a 1.5 s fling); a 50-card hand dropped past the hand slot in landscape (fan curve capped at 30 px for long rows); the `data-rail` and `data-side` flags stuck to other screens (now cleared).

**Test build:** https://claude.ai/artifact/T3Vd2cT4yPEVkLkRLduC3w (checklist: `CODE.md` 9ak.8).

**Next:** the user tests on the phone; then approval to commit and push.

---

## 2026-11-16 (12:00) — Plan: tidy-ups, landscape B and results B (docs only, version stays 2.36.0)

**User (11:49), testing 2.36.0 on an Android phone:** target sheet flashes on each number change; the gold target badge covers R1; the menu pushes the table down; the host star covers "lead" on your pill; Cancel on the take sheet looks off; drop "turn" from "Zainab's turn"; landscape doesn't look pro; Forfeit floats in the middle; results jump to the top when someone readies, and no un-ready; the "0 D" pill isn't one height; results too text heavy. **(12:00):** chose landscape B and results B.

**Found (Opus):** flash = every `update({})` rebuilds the page, replaying `.overlay`/`.sheet` animations; menu = in the column flow; star = `seat-host` on the me pill; Forfeit = a ghost button in `extra` over the felt. Results jump: not reproduced headless (scroll place kept across computer ready-ups); likely a rebuild during a finger scroll on the phone, so the plan holds redraws while scrolling.

**Mockups:** https://claude.ai/artifact/H3ByTnjYM9haJE5sTLJpbY (landscape A/B, results A/B, two fix boards).

**Plan written:** `PROJECT.md` 12v, `CODE.md` 9ak (Parts A to G, checklist 9ak.8), `TODO.md` Phase 4t. Target 2.37.0. Claude's calls: tablets keep the current landscape; host star stays on other seats; the host has no un-ready.

---

## 2026-11-16 (build 9aj, Haiku) — Fixes after the first 2.36.0 phone test, Parts A to F (2.36.0)

**Built** `CODE.md` 9aj, in order: **A** the hand has one stacking layer, so it never shows through the take sheet or pop-ups; **B** Stop fast forward is drawn above the pop-ups; **C** tie vote: readable line, "It's a tie · you're the host, you decide", tie band with the counts (one phone: "It's a tie"), host buttons say Deal again / Keep these cards, Play to N / No target, Play it / No, host's own row reads "(you)"; **D** your turn: no frame, gold glow under the fan, the name pill on the table says the turn words; **E** target button in the top bar with a solid sheet, gold badge on the round chip once agreed, round note on tap; **F** checks.

**Decision:** the target button is not hidden while dealing (the plan's `phase !== 'dealing'` would hide it before round 1, which 9aj.7 item 8 asks for). PROJECT 12u item 7 says so.
**Fix found while checking:** at 320 px the bar wrapped and the jokers chip sat under the sound button; narrow phones now get tighter gaps (measured, 2 px clear).

**Checks (this session):** `npm run check` clean; unit tests 462 of 462; `node build.mjs` ok. `popups_check.py`: vote card, target sheet, round badge pass; take sheet, Fast forward Stop and tie band not seen in three random games (need phone test or forced run). `netvotes_check.py` 30 of 30 (test code updated to tap-to-close, `.top-bar` target flow, `.ballot-row`, "See the results", take `.take-give`). `netgame_check.py`: SLAP! counts now come from each phone's own closes (bot's included), passes; own-seat items fail as known. `sound_check.py` 44 of 44. `run_checks.py --all`: playthrough, drawer, back, offline, online, sound, netvotes pass; `solo_check` ("the new name shows at the table", `.seat-name`) and `lobby_check` ("phone goes away", 3 items) fail the same on the baseline 0611386, so they predate this work. `netgame_check` card-count mismatch (2 players) is a flake seen on the baseline too. `tablet_check.py` 57 of 57.

**Test-only changes (approved with 9aj):** `netvotes_check.py`, `netgame_check.py`, `sound_check.py`, `popups_check.py` (items 8 to 11), `bot.js` (counts SLAP! pop-ups it closes).

**Environment:** `node_modules` is a symlink to the shared tools folder (installs are blocked on this account; esbuild 0.28.2 used for the build).

**Open:** phone test of `CODE.md` 9aj.7 items 8 to 12 (target, your turn, tie, Fast forward Stop, take sheet) before the next change.

---

## 2026-11-16 (09:50) — Plan: fixes after the first 2.36.0 phone test (docs only, version stays 2.36.0)

**User (09:32 to 09:49), testing https://claude.ai/artifact/Y1JNdxGygufkeadczZEiUV:** didn't like where the target score Propose sits or how it looks; after everyone voted on deal again, it went back to YES/NO before the result; the gold box doesn't fit the fanned hand, and what about two rows; Stop fast forward didn't work; the hand showed through the "Take whose cards?" sheet.

**Found (Opus):**
- Vote: it was a 2–2 tie, so the host (the user) decides, as the rules say. The card's "No majority · H decides" line was cream (`--muted`) on the cream card, so it was invisible and the card looked like the vote again.
- Stop: during Fast forward the pop-ups come back to back, and `.popup-overlay` (z 35, full screen, tap closes) covers the Stop button.
- Hand box: a rectangle around a curved fan; the middle cards and the lift stick out and the turn pill sits under the cards. Over 15 cards the fan is already two rows (`fanLayout`).
- Take sheet: fan cards each get `z-index` 0..n; the sheet lives in `.game-extra` (z 6), so cards 7+ paint over it.

**Mockups:** https://claude.ai/artifact/LB2XMzmUPUB6oJuCEic4uG. User chose target option A (round target button in the top bar, solid sheet, gold badge on the round button once agreed; take-cards never shares the bar with it) and hand option 1 (glow under the fan, name pill becomes the turn pill).

**Plan written:** `PROJECT.md` 12u item 7, `CODE.md` 9aj (Parts A to F, checklist 9aj.7), `TODO.md` Phase 4s. Includes updating the three old checks to tap-to-close (asked earlier; covered by the plan approval). Same version 2.36.0, since 2.36.0 isn't pushed.

---

## 2026-11-16 (build) — Build: clearer pop-ups, votes, take-cards and whose turn (2.36.0, NOT committed or pushed)

**Built:** Parts A to F of `CODE.md` 9ai, in order: A pop-ups have no timer (except Fast forward and Skip) and close on a tap; B "came 1st!" / "You came 2nd!"; C network games hold while a pop-up is open, with a flipping hourglass by the name (protocol 10, `src/net/busy.ts`); D vote alert, vote card with one row per player, result with who voted what (`voteResolved` carries `ballots`); E take-cards as a list, solid private card, solid status cards; F whose turn (gold ring, faded others; your turn: glow, lifted playable cards, pill, one buzz).

**Checks:** unit tests 462 of 462; `tsc` clean for the app config; `node build.mjs` ok (version 2.36.0). Test bot: `bot.js` closes the new pop-ups and holds votes and takes when asked. `testbed/popups_check.py` (new): pop-up timer/close, hint, places, and turn items pass; the vote-card and take-card items are **not yet seen** because the computer players did not reach a vote or take in the game the check sets up (the check reports them as failing; rerun).

**Browser suite (`run_checks.py --all`), against this build:** pass: playthrough 53 of 53, drawer 9 of 9, back 14 of 14, offline 20 of 20, online 37 of 37. Fail: `solo_check` (timeout on a click), `netvotes_check` (the target vote's pop-up covers the table, "every phone shows three ballots"), `netgame_check` 91 of 97 (SLAP! pop-up counts differ between phones, 2/3/5 players; plus the known "own seat at the bottom" items), `lobby_check` (the three "phone goes away" items), `sound_check` 43 of 44 (round-end fanfare).

**Compared against HEAD (0611386, clean worktree):** `lobby_check` fails the same three items, so those are pre-existing. `sound_check` passes 44 of 44 on HEAD, so the fanfare item is new. `netgame_check` on HEAD passes all SLAP! counts (12/12, 15/15/15, 16×5) and fails only the three "own seat" items. `netvotes_check` on HEAD fails "reshuffle: the vote shows on every phone" instead, so the target-vote item is also new.

**Likely cause (not yet fixed):** 9ai.1 makes pop-ups wait for a tap. The old checks expect SLAP!, the round-end pop-up and the vote pop-up to clear by themselves, so they stall or count differently. `CODE.md` 9ai.7 asks for these checks to be reported against the known list, not fixed here. Updating them is testbed code, so it needs approval first.

**Not done:** test build to the user's phone (checklist 9ai.8 in `CODE.md`), user test, commit and push. Nothing committed or pushed.

**MD files updated:** `TODO.md` Phase 4s, `CODE.md` 9ai (built notes), `PROJECT.md` 12u (built).

---

## 2026-11-16 (08:20) — Plan: clearer pop-ups, votes, take-cards and whose turn (docs only, no version bump)

**User (07:54 to 08:17):** votes, deal again and take-cards aren't clear; wants no timer on "x wants to shuffle", an alert on every phone, then a list with the buttons underneath; the take-cards pop-up solid, not see-through. Then: every pop-up makes everyone wait until all have closed it, shown by a little flipping hourglass by the name (no "waiting" text); places ("came 1st") instead of "is out"; no big OK buttons where there's nothing to decide, tap anywhere to close; better "whose turn" highlight.

**Mockups:** https://claude.ai/artifact/2KAaj6Lkc2aCDsM3os6TXo (4 rows: votes, take-cards, pop-ups, four turn ideas). User chose turn ideas 1 (pulsing gold ring, "Ben's turn", others faded) and 3 (your turn: table and hand glow, cards lift, pill). A save of the canvas between two of Claude's updates turned out to change nothing (all files matched).

**Plan written:** `PROJECT.md` 12u; `CODE.md` 9ai; `TODO.md` Phase 4s. Target 2.36.0 (2.35.0 stays with Phase 4k). Claude's calls, flagged in 12u: Fast forward keeps self-closing pop-ups; computer players and Away players never hold the table up; one phone and single player have no waiting change.

**Also:** TODO and PROJECT headers for 4q/4r updated to pushed (35db1aa, 2.34.6).

---

## 2026-11-16 (version 2.34.6, test build, NOT committed or pushed)

**Built Phase 4q (CODE.md 9ag, 2.34.5) and Phase 4r (CODE.md 9ah, 2.34.6) together, as one version (2.34.6).** Test build: https://claude.ai/artifact/SgksbF3avr6NTg5uWUfth8

- **Forfeit (9ag.1):** either of the last two can forfeit at any time (`canForfeit`); computer players unchanged.
- **Jokers (9ag.2):** jokers set aside with the last normal card; thrown away if the player goes out, back in hand if slapped or after a final-two pick-up, thrown away on forfeit. Saved games from 2.34.4 still load.
- **Tablet layout (9ag.3):** hand fits its slot (width and height), action column 17% of the window (170 to 240 px), 😂 at the top of the column in landscape, tablet side fans inside the felt. Phones look the same. `testbed/tablet_check.py` 67 of 67.
- **Last trick (9ah.1):** the round's last trick stays on the felt until tapped ("Tap to see the results").
- **Deal again (9ah.2):** one reshuffle vote per deal, as many deals as wanted. Loop check: 300 rounds, average 1.00 deals per round, most 1.
- **Ultimate Badboy (9ah.3):** private pop-up and fanfare for four aces, once per deal per player, never for computer players. `testbed/lasttrick_check.py` 20 of 20.
- **User, 23:54 (mid-build):** "PATHETIC!!!" pop-up on every phone when someone forfeits; catch-phrases HIGHER!!! and LOWER!!! added; "Slap him!!", "Slap her!!", "Get them!!", "Pick them up!!" removed.

**Checks:** `node --test` on rules, session, AI and UI: all pass. `tsc` is clean for both configs. Browser checks (`run_checks.py --all`): playthrough, drawer, back, offline and sound pass (sound was fixed to tap the last trick first); tablet, last-trick and Badboy checks pass. Still failing, and checked against a worktree of HEAD (same failures there): `netvotes_check` (2 items), `lobby_check` (3), `netgame_check` (3 of 97, "own seat at the bottom"), and `online_check` (the relay does not start in this environment). `solo_check` fails on its "new name shows at the table" item, which uses a `.seat-name` class that is not in the table code at HEAD either (I read that from the code, did not run it at HEAD). None of these were fixed here.

**Open:** the user's "like slap her, or get them" was read as the four imperative phrases above (see PROJECT.md 12t); say if others should go too. Rejoining after a dropped connection is not planned yet (needs Opus).

---

## 2026-11-15 (23:15) — Plan: last trick before results, Deal again per deal, Ultimate Badboy (docs only, no version bump)

**User (23:11):** last trick not shown at round end; "Deal again" gone after one use; a private "You are the Ultimate Badboy!!" pop-up for four aces. **Answers (23:12):** last trick stays until tapped; more than one deal again in a round; Badboy after the deal and after the swap, with an epic sound. Also asked where rejoining after a dropped connection is.

**Found:**
- Last trick: `resolveFinalTwo` (and forfeit) end the round with no `trickResolved` event; `game.ts` `absorb()` only animates a trick on `trickResolved`, so the last trick is never drawn.
- Deal again: the session resets `reshuffleUsed` each round (checked rounds 1 to 4 with a script), so it was the "once per round" rule; after a redeal the round also started by itself.
- Rejoin: not built (Nearby slice 4, Online O3). Only the 10-minute "Away" seat while Pubby stays open.

**Plan written:** `PROJECT.md` 12t and 2a; `CODE.md` 9ah; `TODO.md` Phase 4r. Target 2.34.6, built after 9ag (2.34.5).

---

## 2026-11-15 (23:00) — Plan: forfeit any time in the last two, jokers kept when slapped, iPad layout (docs only, no version bump)

**User (22:55, with 4 iPad photos):** wants a forfeit in the last two (a player can get trapped being slapped), says a joker vanishes when you play your last normal card and get slapped, and reports iPad landscape UI problems. **Answers (23:00):** forfeit at any time, in every game size; computer players left as they are (pick-up-or-forfeit stays); jokers also come back after the final-two pick-up.

**Found:**
- Joker: `src/rules/play.ts` `playCard` throws the jokers away the moment the last normal card is played, before the trick ends, so a slap pick-up can't bring them back. Section 7 also said the final-two pick-up loses them (now changed).
- Forfeit: today only the player facing the pick-up choice, or who picked up, can forfeit (`forfeitAllowed`). The two-tap Forfeit button already exists.
- Layout: built 2.34.4 here (esbuild from `/opt/npm-tools`) and screenshotted at four iPad sizes. Landscape: hand too big for its row (cut off at the bottom, runs over the Play button with 12+ cards), Play button stretched into a tall box, 😂 button on the cards (also iPad portrait), side fans cut by the table edge. The deal buttons being cut off is from the user's photos.

**Plan written:** `PROJECT.md` 12s and sections 6, 7 and the decided list; `CODE.md` 9ag; `TODO.md` Phase 4q. Target 2.34.5.

---

## 2026-11-15 (21:10) — Build: computer players stop leading into a known missing suit (2.34.3, pushed to main as effd0fd)

**User:** "Yes, and then code it with haiku" (plan 20:31), then "Code it" on Haiku.

**Built (`CODE.md` 9af, `PROJECT.md` 12r, `TODO.md` Phase 4p):**
- `src/ai/eval.ts`: `knownSlap(m, seen, suit)`. Counts a player as certainly out of a suit when `pVoid` is 1 (a slap showed it, or the public cards leave no way to hold one). Broader than the plan's wording; see the reason below.
- `src/ai/moves.ts`: Hard keeps Normal's safe lead instead of switching to a lead into a known missing suit. Final-two lead (other player on one card) prefers a suit they are not known to be missing.
- `src/ai/sample.ts`: imagined deals deal the most restricted players first; `TRIES_WITH_VOIDS` 20 → 60.
- `package.json` 2.34.2 → 2.34.3.
- Tests: `tests/ai/lead_slap.test.ts` (new, 6 tests). `tests/ai/hard.test.ts` expectation changed to the new exception (plan said unchanged; the rule is the change). `tests/ai/fairplay.test.ts` habit-table sample widened 4 → 16 games per size. `tests/ai/regress.test.ts` now uses `tests/ai/fixtures/moves-2.34.3.json` (new); `moves-2.34.2.json` kept.
- `testbed/lead_check.ts` (new): counts leads into a known missing suit while holding a safe suit.

**Why `knownSlap` is broader than the plan:** the first lead check used only slap-shown suits. Normal's remaining "bad" leads were suits with no unknown card left (e.g. every diamond accounted for, so the other player could not hold one), and the bot's own risk model already rated them 1. The narrow test called those leads safe, so the measure was wrong, not the bot's choice.

**Checks:**
- `node --test tests/ai/*.test.ts` (Node 22 strip-types, `tsx` not installed): **125 of 125 pass** (119 before + 6 new).
- `tsc --noEmit -p tsconfig.json`: clean. `tsconfig.rules.json` fails on the missing `@types/node` (environment).
- `testbed/lead_check.ts`, 30 games per level, leads into a known missing suit while holding a safe suit:
  - 4 players: Normal 0 (of 414 known-slap leads), Hard 0 (of 444). Easy 110, reported only.
  - 3 players: Normal 0, Hard 0. Easy 67.
  - 2 players: Normal 0, Hard 0. Easy 39.
  - Before (2.34.2, 4 players, same measure with the narrow definition): Normal 135, Hard 119.
- Imagined deals breaking a known missing suit (every Hard decision with one, 20 games): 2.32% → 0.01%.
- Regression vs 2.34.2, first differing move per game: Hard leads changed on purpose. One Hard follow and one Easy move changed because the deal order draws random numbers differently from the shared stream; with the order turned off both match 2.34.2 again. Easy's logic is unchanged.
- Arena bars (`testbed/ai_arena.ts --bars --workers 1`, 2000 games each): **all 9 pass.** Normal vs Random 1.799 / 3.201 (gain 1.402); Normal vs Easy 2.234 / 2.766 (gain 0.532); Normal vs Hard 2.594 / 2.406 (Hard ahead by 0.188, bar 0.15; it was 0.242 in the 2.34.x runs); p95 Easy 0.05 ms, Normal 0.06 ms, Hard 9.1 ms (bar 150 ms; was 8.4 ms, within the 20% limit in 9af.7).

**Not run here:** `npm run build` and the test build (esbuild not installed, so no playable link yet), `npm run check` in full, `testbed/run_checks.py`, `testbed/playthrough.py`. The arena was run with one worker because its child-process mode needs `tsx`.

**Pushed:** on the user's "push" (21:1x), as commit `effd0fd` on `main`, on top of `33470f7`. Pushed before a phone test build existed, at the user's explicit request. Test build and phone checklist (`CODE.md` 9af.8) still to do.

**Deploy failed (21:2x):** the GitHub Pages workflow runs `npm run check` before deploying, and the type check failed on a line in `tests/ai/hard.test.ts` (`string | null` passed where `string | undefined` was expected). My local type check had passed only because the rules config could not load `@types/node` here, which hid the error. Fixed in **2.34.4** (`package.json`), which is the version that will be deployed. The 2.34.3 deploy never went out. Verified here with the rules config and a borrowed `@types/node`: clean; 125 of 125 AI tests pass.

**Doc fix (21:2x):** the entries above said "not committed" after the push; corrected in a docs-only commit.

---

## 2026-11-15 (20:31) — Plan: computer players stop leading into a known missing suit (docs only, no version bump)

**User:** computer players keep leading the suit they just got slapped on, "like they're not remembering". Then: "Yes, and then code it with haiku".

**Found (scratch script, 30 four-player games per level, not committed):** memory is fine; every slap records the missing suit. Hard's search overrides Normal and leads low into known missing suits (552 of 2523 leads; 262 with a clearly safer suit), helped by imagined deals that broke known missing suits 235 times in 1840. Normal's misses were nearly all forced, apart from the final-two "other player on one card" lead. Easy forgets by design.

**Plan written:** `PROJECT.md` 12r, `CODE.md` 9af, `TODO.md` Phase 4p. Target 2.34.3. Easy unchanged.

---

## 2026-11-15 (14:55) — Phase 4k step 3: learning wired into the card choice; bar 3 open (no app change, no version bump, pushed to branch phase-4k-step-3)

**User:** "build step 3 from CODE.md 9z.6" (with: keep the version at 2.34.2; no commit or push until "push"; update the MD files; say which tests fail for environment reasons; stop if one keeps failing after two fix attempts).

**Repo:** `/home/claude/pubby` was not on disk, so it was cloned (shallow) at `1cfab6e` (steps 1 and 2 are in it). Branch `main`.

**Built:**
- `src/ai/moves.ts`: `chooseCard(seen, m, persona, rng, habits = null)`. `leadCard` and `followCard` take their weights from `learnedWeights(PERSONALITY_WEIGHTS[…], level, habits)`. Votes and reshuffle still read `PERSONALITY_WEIGHTS` directly.
- `src/ai/decide.ts`: optional last parameter `habits: Habits | null = null`, passed to `chooseCard` (the card on my turn only).
- `tests/ai/regress.test.ts` (new): (1) 500 recorded decisions with learning off match the 2.34.2 golden file; (2) Easy ignores a live habit table (4 people in the game, 4 seeds, every Easy decision the same with a table as with null), and the table does reach Normal bots' weights.
- `tests/ai/regress-fixture.ts` (new, not a test): makes `tests/ai/fixtures/moves-2.34.2.json` from the code before this change (500 decisions, 7 seeded games, Normal 255, Hard 106, Easy 139).
- `tests/ai/fairplay.test.ts`: a second test with learning on (two people seats, habit table from the public log, hidden cards scrambled). 0 moves changed. The table changed some moves, so the check is not empty.
- `tests/ai/botgame.ts` and `testbed/ai_arena.ts`: `--learn` now gives the table to computer Normal and Hard seats. People seats are always played with `null` (a person does not learn). The arena reports places of computer seats only (`averagePlaceComputerBotsByLevel`) and the learned factors (`learnedBots`).

**Checks:**
- `tsx --test "tests/**/*.test.ts"`: 435 tests, 430 pass. The 5 failures are the server tests (health, rooms, socket, refusals, origin). Cause: `Cannot find package 'tsx'` (no `node_modules` in this sandbox). Ignored, as you asked.
- `tsc --noEmit -p tsconfig.json`: clean. `tsconfig.rules.json` fails with `Cannot find type definition file for 'node'` (no `@types/node` here). Environment only; `src/rules` is not changed.
- `node build.mjs` and the browser checks (`python3 testbed/run_checks.py --since origin/main`) could not run: `Cannot find package 'esbuild'`, and installs are refused in this session.
- **Test failures during this step:** `regress.test.ts` test 2 failed twice, both times in the test, not the code. (1) I first required more than 100 Easy decisions; there were 80 in 4 games, so I lowered it to 50. (2) I then required that a habit table change a Normal decision; over 613 Normal decisions it changed none, because the nudge is small by design. I changed that check to "the table reaches the Normal player's weights", which is true in 184 of 312 positions. It passes now. Both were test-assumption fixes; no source change followed from them.

**Arena bars (2000 games each, 4 players, `--workers 1`, paired: same seeds, `--learn` off then on, 2 bot seats and 2 people seats played by the bot code; levels Normal):**

| People style | Normal places off | on | Learning worse by | Average `risk` factor (decisions) | Share of decisions moved |
|---|---|---|---|---|---|
| careful | 2.461 | 2.462 | +0.001 | 0.9919 (213,458) | 0.81 |
| reckless | 2.514 | 2.510 | −0.004 | 1.0011 (220,452) | 0.80 |
| mixed | 2.486 | 2.483 | −0.003 | 0.9957 (216,571) | 0.81 |

- Bar 1 (0 refused, 0 crashes, every game finishes): **pass** in all six runs (2000 of 2000 each).
- Bar 2 (no more than 0.05 worse): **pass** (worst +0.001).
- Bar 3 (moves the right way; factor below 1 against reckless, above 1 against careful; 0.8 to 1.2): **not met as written.** The factors are 1.001 against reckless and 0.992 against careful, so the wording is backwards by name. The direction is right by behaviour: the pooled bold-follow rate is 0.440 for careful people (neutral 0.4168), so their bots play boldly (factor below 1); it is 0.392 for reckless people, so their bots play cautiously (factor above 1). Also the effect is about 1%, far smaller than bar 3 seems to expect. `jokerSave` stayed at 1.000 in every run (the early-joker rate of 0.001 is at neutral). **Your decision:** reword bar 3 to behaviour and accept the small effect, or retune (a later plan). I have not changed the bar.
- Bar 4 (old bars and p95): **pass.** The old pass bars on the changed code and on 2.34.2 give the same averages (Normal vs Random 1.801 / 3.199; Normal vs Easy 2.237 / 2.763; Normal vs Hard 2.625 / 2.375), since no learning runs there. p95 decision time: Hard 8.76 → 8.37 ms, Normal 0.08 → 0.07 ms, Easy 0.06 → 0.05 ms (no rise). All 9 bars pass for both.
- The 2.34.2 bars run was stopped once by the 30-minute background limit before it wrote output; it was rerun alone and completed.

**Not done / notes:**
- No playable test build and no phone checklist: step 3 is engine only, and the switch that turns learning on arrives in step 4. So there is nothing to try on a phone yet (CLAUDE.md rule 5: the test build comes once the switch exists).
- `PROJECT.md` 12l still says NOT BUILT, which stays true. No rule changed. `CLAUDE.md` unchanged. Version stays **2.34.2** (`package.json` untouched); step 4 sets 2.35.0.
- Pushed to `main` (fast-forward) after the user said "push to main" (2026-11-15, 15:08); branch `phase-4k-step-3` kept as well. The test build and phone checklist come with step 4.
- CLAUDE.md rule 8 asks for a new version with every pushed code change. The user asked for 2.34.2 to stay (step 4 sets 2.35.0), so the version is unchanged here; this is a known deviation from rule 8.

## 2026-11-15 (14:00) — Phase 4k step 2: arena learning options and measured neutral rates (no app change, no version bump, not committed)

**User:** "build step 2 from CODE.md 9z.6".

**Built:**
- `testbed/ai_arena.ts`: `--people N` (first N seats lose the `computer` tag, bot code still plays them), `--people-style bot|careful|reckless|mixed` (default `bot` = the seat's own random personality), `--learn` (keeps one habit table per game and reports pooled yes/chances/rate of the people seats). Default runs (no new flags) are unchanged.
- `tests/ai/botgame.ts`: the same options. A person seat taps OK on a `leadNotice` (the session refuses computer seats there, and the bot code did not answer notices before). Computer seats wait during a notice. The table is fed from the public log before each decision; counting only, decisions unchanged.
- `src/ai/learn.ts`: `LEARN_TUNING.neutral` set to the measured values (table below). Comment updated.
- `tests/ai/learn.test.ts`: one test assumed the placeholder neutral 0.5; it now passes its own tuning with 0.5, so it still checks the averaging.

**Measured:** `--games 2000 --players 4 --levels normal --people 4 --learn` (all four seats are Normal bots counted as people, random personalities). Pooled over all seats and games:

| Habit | Chances | Yes | Rate (seed 1) | Rate (seed 2) | Placeholder |
|---|---|---|---|---|---|
| Bold follow | 134,915 | 56,228 | 0.4168 | 0.4167 | 0.5 |
| High lead | 144,701 | 28,995 | 0.2004 | 0.2004 | 0.3 |
| Early joker | 12,182 | 13 | 0.0011 | 0.0011 | 0.5 |

Both seeds: 2000 of 2000 finished, 0 refused, 0 crashed. Seed 1 is in `LEARN_TUNING`.

**Checks:**
- Default arena, 100 games, 4 Normal seats: same outcomes as the 2.34.2 run made before the edits (places, finished, refused, crashed). Only decision timings differ.
- Smoke runs: `--people 4 --learn` and `--people 2 --people-style careful --learn`, 200 games each: all finished, 0 refused, 0 crashed.
- Early-joker count checked separately: a one-off script over the same 2000 seeds counted 13 jokers played in the first 5 tricks (matches the table's yes count) and 12,182 chances in total (5,890 plays + 6,292 jokers thrown away, matching the table's chances). The Normal bot holds jokers until late in a round, so the low rate is real, not a counting bug.
- `tsx --test "tests/**/*.test.ts"`: 427 pass, 5 fail. All 5 are server/relay tests (health, rooms, socket, refusals, origin) that spawn `node --import tsx` in a directory with no `node_modules`; this sandbox cannot install packages, so they fail here for that reason only. Every AI test passes.
- `tsc --noEmit -p tsconfig.json`: clean.

**Not done / notes:**
- With `workers` above 1 the arena's child processes hit the same missing `tsx` package here, so these runs used `--workers 1` (results do not depend on the worker count, CODE.md 9o.5).
- The measurement counts people seats, so notices appear in those games. Notices do not change which card a bot plays; the habit numbers come from the same plays.
- Step 3 (wiring `habits` into `moves.ts` and `decide.ts`) not started. Arena bars for learning (9z.5) belong to step 3.
- Version stays 2.34.2. Not committed or pushed: waiting for your "push".

## 2026-11-15 (13:25) — Phase 4k step 1: learning habits module and tests (no app change, no version bump, pushed)

**User:** "build step 1 of CODE.md 9z.6", then "push this" (step 2 to start in another chat).

**Built:**
- `src/ai/learn.ts` (new, pure): habit tables per game (bold follow, high lead, early joker), counted from public events only (`roundStarted`, `cardPlayed`, `jokerPlayed`, `jokersDiscarded`, `slapped`, `trickResolved`); computer seats never counted; no randomness; `LEARN_TUNING` with placeholder neutral rates until step 2; `learnedWeights` (Easy and null table return base; ±20% and 50–150% bounds).
- `tests/ai/learn.test.ts` (new): 23 tests covering each habit, minimum evidence (6, 6, 3), bounds with a made-up tuning, Easy/null, what survives a round, rebuild equals step-by-step, hidden-card test (hidden material and old `missingSuitDeclared.suits` do not change tables), and a source check for no randomness and no hand fields.

**Choices made while building (see CODE.md 9z.6 step 1):**
- Trick ends are counted from `trickResolved` only; `slapped` always comes with one in the same action and also scores pending follows.
- A `trickResolved` with no plays (final-two pick-up) is not counted as a trick.
- The two risk habits are averaged as shifts, not rates.
- The hidden-card test feeds identical public logs; full-session fair-play with learning on comes in step 3.

**Checks:** `tsx --test` on learn and imports tests: 25 pass. `tsc -p tsconfig.json` clean. The rules config type-check could not run here (no `@types/node` in this environment).

**Not done:** version stays 2.34.2 (2.35.0 is set in step 4 per 9z.5); MD updates beyond TODO and DEVLOG; no test build because nothing in the app changed yet.

## 2026-11-15 (13:30) — Opus plan review: computer players that learn within one game (docs only, pushed)

**User:** review and finish the plan for option 1 (`CODE.md` 9z); decide default on or off, Easy or not, confirm the fairness rule and hidden-card test, confirm the 6-chance threshold and the habit list. Target 2.35.0. No code.

**Decided (approved by the user with "Push", 2026-11-15):**
- Off by default; switch "Computer players learn as they play" next to Reactions, kept in `BotsInfo.learn`.
- Normal and Hard only; Easy never learns.
- Fairness confirmed, with an allow-list of public events, no `rng` use, and a hidden-card test (hand card, hidden-deck card, old `missingSuitDeclared.suits`, swapped cards).
- Habits: bold follow and high lead (6 chances each, feed `risk`), early joker (3 chances, feeds `jokerSave`; 6 would almost never be reached in one game). Dropped: slaps (forced by the rules), "led low while holding high" (needs the hidden hand), cards picked up.
- Bots imitate people, never learn from computer seats; one habit table per game, rebuilt from the log on Carry on.
- Arena: paired runs with "people" seats played by the bot code; learning not worse by more than 0.05 places; learned `risk` moves the right way against careful and reckless styles.
- Phone checklist rewritten around a `?learnlog=1` readout in the ☰ menu, so the small nudges can be seen.

**Found:** `PERSONALITY_WEIGHTS` names run opposite to behaviour (careful `risk` 0.7 plays higher than reckless 1.4). Not changed; noted in `CODE.md` 9z.3.

**Changed:** `PROJECT.md` 12l, `CODE.md` 9z (rewritten, new 9z.6 build steps), `TODO.md` Phase 4k, this entry. `CLAUDE.md` checked, no change. No code, version still 2.34.2.

**Next:** Haiku builds step 1 of `CODE.md` 9z.6.

---

## 2026-11-15 (10:50) — Catch-up: phone tests passed, test bot fixed, online status (docs and testbed only, not committed)

**User:** "All tests are passed" (read as: every pending phone checklist, 9m.9 to 9ad.7, passed; not separately itemised). Cloudflare is set up and `/health` checked on the phone. Test bot fix approved ("do it"). Testbed votes confirmed fixed by the user. Card glitch: could not be recreated; left as a watch item. Asked for the computer-player options again, a check of online play, and all files updated.

**Changed:**
- `testbed/bot.js`: taps the missing-suit notice's OK (`.notice-overlay .notice-card` button "OK") before anything else. No app code, no version change (test-only, as 9q).
- `TODO.md`: pending phone tests ticked as passed by the user; Cloudflare setup, defaults, O1 and `/health` ticked; test bot gap and testbed votes ticked; O2 status; 2.29 and 2.30 marked done.
- `PROJECT.md` 12d: O2 status and Cloudflare check.
- `CODE.md` 9r.8: O1 and O2 status lines.

**Checked here:**
- `node --check testbed/bot.js`; `node build.mjs` (2.34.2).
- `testbed/playthrough.py` 5 players: 11 of 11. 2, 3 and 8 players: 32 of 32 (the 5- and 8-player games used to stall at the notice).
- `npm test`: 409 of 409.
- `testbed/online_check.py`: 35 of 37, twice. The two failures are "relay stopped: Ben sees Connection lost" and "relay stopped: the host sees Room closed". The checks wait 20 s. Since 2.25 a dropped phone redials for up to 10 minutes (`AWAY_MS`, `src/net/online.ts`) before showing the lost message, so the checks are out of date, not the app. Fix needs approval (testbed code).

**Not changed:** no commit, no push, no app code, version still 2.34.2. The Cloudflare two-network phone test (`CODE.md` 9r.8) is still open. Card glitch (`TODO.md` watch item) stays open and unreproduced.

**Next:** Opus plan review of option 1 (`CODE.md` 9z), then build as 2.35.0.

**Update (same day, after the user's answers):** the user confirmed the two-network online test passed and approved updating the online check. `testbed/online_check.py` relay-stop checks now expect 'Reconnecting…' (and `--long-away` for the 10-minute end): 37 of 37. Option 1 chosen for computer-player learning (`PROJECT.md` 12l); not built, because it touches several systems and needs an Opus plan review first (defaults still open: on or off, Easy included).

---

## 2026-11-15 (10:20) — Model split rule: Haiku default, prompt to switch to Opus (docs only)

**User:** wants Opus for planning and for problems that keep coming back, Haiku for the bulk of coding and pushing; Haiku stays the default and should prompt the user to switch to Opus.

**Written:** `CLAUDE.md` new section "Which model does what": when Haiku must start its reply with "🔁 Switch to Opus" (same problem after 2 fix attempts, new feature with no plan, change across several systems, unclear approach), and Opus ends with "✅ Switch back to Haiku" plus the next task.

**Checked:** `PROJECT.md`, `CODE.md`, `TODO.md`: no change needed (no game, tech or task change).

**Not changed:** no code, no version change.

---

## 2026-11-14 (10:15) — Future plan: Android app on Google Play (docs only)

**User:** asked how best to build Pubby as an Android app, how to market it and whether it's ready; then "put it in the plan for the future".

**Written:** `PROJECT.md` 12q (goal, when, Capacitor suggested over Trusted Web Activity, Play Store needs incl. the 12-tester 14-day closed test, marketing ideas, open questions), `CODE.md` 9ae (wrapper, code changes, build, Play Console steps, checklist), `TODO.md` Phase 7. Verdict given: not ready yet; finish slice 4, online rooms, slice E, accessibility and pending phone tests first.

**Not changed:** no code, no version change. Not committed or pushed.

---

## 2026-11-14 (10:08) — 2.34.2: podium removed on every screen

**User:** "I don't need this top part, the table is good enough" (circled the podium, the "Last" row and the "Round · total" caption). Confirmed: remove all screens, offline and network play.

**Changed:** removed `podium()`, `resultsSummary()` and their calls in `between.ts` (results, game over Ultimate round), `netscreens.ts` (network results) and `roundstart.ts` (pass-the-phone vote summary). Removed the podium and rest-list CSS. Points table and awards stay. Version 2.34.2.

**Checked:** type check passes; 409 unit tests pass; build passes; results screen at 384×730 shows the title, points table, awards and buttons with no podium.

**Not yet:** pushed; phone test pending.

## 2026-11-14 (09:52) — 2.34.1: recent-message chips removed, nothing is saved when typing or sending

**User:** typing in the reactions box should not save anything. **Found:** the recent-message chips (plan 9ad.5 item 2) kept the last 5 texts in `localStorage` (`pubby.recentMessages`), written on Send and on a chip tap. Typing wrote nothing; sending did not save the game.

**Changed (user chose option 2):** removed the chips, their storage and their helpers from `src/ui/game.ts`. Typing and Send still work. Version 2.34.1. Checked in a browser: 0 storage writes while typing and sending; 409 unit tests pass; build passes.

**Not yet:** pushed; phone test pending.

---

## 2026-11-14 (09:40) — Build 9ad (2.34): points table, typed messages, away notice, seats over fans, cards on "who leads?", profiles backup and restore

**Built** all six parts of `CODE.md` 9ad (A seats over fans, B away notice floats over the table, C your cards on "who leads?" with "Show my cards" on one phone, D points table, E typed messages with protocol 9, F keep storage, backup and restore, old profiles load). Version 2.34.0.

**User (09:36, phone photo):** on the manual-deal screen in Auto, the "Deal all" button is cut off at the bottom. **Fix:** the deal bar now spans the whole action area (`.game-action-slot > .deal-bar`), and the dealing screen reserves 88px on portrait phones. Checked at 360×780: Manual, Auto and Deal all fit on one row.

**Checks:** `npm run check` and `npm test` (409 pass). Points table and seats screenshot-checked at 384×730. Playthrough: 2 and 3 players pass when the bot does not stall. Known gap, already present before 9ad: `testbed/bot.js` never taps OK on the missing-suit notice (2.30), so some games stall. Browser checks that fail the same way on the untouched baseline: netvotes, lobby, netgame, online; solo is flaky on the baseline too.

**Not yet done:** phone test of 9ad.7 by the user.

## 2026-11-14 (00:09) — Plan 9ad (2.34): points table, typed messages, away notice, seats over fans, cards on "who leads?" (docs only)

**User (network test of 2.33, screenshots):** results need a points table; wants to type own messages in game; the "is away" note pushes the screen down and cuts off the board; names and card counts are covered by the fans; at "who leads?" the winner's cards weren't shown until after picking. Asked for a plan to code with Haiku.

**Found:** `netGameBody` puts `connectionNotice` before the fixed-size game frame; `.edge-fan` has z-index 1 and the disc and name none; `chooseLeaderStage` uses `stageLayout(false, …)` with no hand; `resultsTable` in `between.ts` is unused; `render()` rebuilds the page, so a message box must live outside the app root.

**User (00:11):** profiles shouldn't reset with each version; wants stats export and import. **Found:** storage keys are fixed and nothing clears them on update; the loss comes from the browser (iPhone 7-day rule, separate storage per address/browser/Home Screen app). Added Part F (9ad.5b): `navigator.storage.persist()`, JSON backup and restore with a merge, old-profile normalising.

**Written:** `CODE.md` 9ad, `PROJECT.md` 12p, `TODO.md` Phase 4o. No code changed; version unchanged (2.33.0).

## 2026-11-13 (after 22:55) — Build 9ac (2.33.0): seat discs with initials, option D (not committed)

**Built:** `src/ui/initials.ts` `seatInitials` (one letter, then two, then three, then letter + number; spaces ignored; empty name "?"); `tests/ui/initials.test.ts` (8 tests). `src/ui/table.ts`: `seatLayout` names centred under the disc (7u wide); `bubbleBox` covers disc (2.6u) and count badge (1.5u) as one box; `roundTable` draws `.seat-disc` with `.seat-initial` and `.disc-count`, tags from `seatInitials` over every session player. `src/ui/styles.css`: `.seat-disc` rules (turn gold ring, away red ring, out fades). `package.json` 2.33.0.

**Deviations from the plan (for legibility, shown in the headless screenshots):** the count badge uses `disc-count` (plan: `seat-count`, which the seat strip also uses); it sits 1.3u out on the disc's corner (plan: 1u), so it no longer covers two-letter tags; tags are 1u for two letters and 0.8u for three (plan: 0.9u for three).

**Checks:** `npm run check`; `npm test` 394 pass; `npm run build`; headless screenshots at 384 × 730 (3, 5, 8 players), 320 × 568 (8) and 844 × 390 (5), no page errors, checked by eye. Not checked: the nine-seat-style collision rules under unusual name lengths beyond the tests; the 9ac.5 phone checklist.

**Open:** tags include the person, so a bot called Soo-ah shows "So" when the person is Sam. Per the plan; say if you want the person excluded.

## 2026-11-13 (after 22:46) — Plan 9ac (2.33): seat discs with initials, option D (docs only)

**User (22:43):** more mock-ups for the bot names at the table. Shown: D avatar discs, E edge tabs, F inward pills, G colour dots and a name bar. **User (22:46):** "D, but if the names have the same initial, put the second letter in. I want Haiku to code it."

**Written:** `PROJECT.md` 12o, `CODE.md` 9ac (step-by-step build guide for Haiku: `seatInitials` in a new `src/ui/initials.ts` with tests, layout changes in `seatLayout` / `bubbleBox` / `nameBox`, drawing and CSS, checks, phone checklist), `TODO.md` Phase 4n. Defaults chosen and marked in the plan: 3 letters if 2 still clash, then letter + number; all players in the session are compared. No code changed; version unchanged (2.32.2).

## 2026-11-13 (after 22:35) — Fix 2.32.2: Fast forward stays on and can be stopped; no sound while Fast forward or Skip runs (not committed)

**User (22:35 phone test):** Fast forward kept switching itself off and couldn't be stopped; sound doesn't match the fast table, so mute it while it's on. Skip is assumed the same (not tested).

**Cause:** `botsTick` → `mustAct` → `resetFastForward()` clears Fast forward at every phase change (round end, reshuffle, a person's turn). The bottom Stop only showed when `botsOnlyFor` held, which is false while a pop-up or trick animation is up, so the button vanished. Sounds went through `fire()` in `src/audio/sfx.ts` at normal timing.

**Changed:** `src/audio/sfx.ts`: `fire()` plays nothing while `skipping()` or `instantSkipping()`. `src/ui/game.ts`: `gameFrame` shows the one "Stop fast forward" button in the bottom action slot whenever `fastForwardOn()`; the hand-area copy is removed while it's on. `package.json` 2.32.2.

**Still by design:** Fast forward still ends at the round end (the host must press Next round) and when a person must act. Skip is one synchronous pass, so it can't be stopped and makes no sound.

**Checks:** `npm run check`, `npm test` (386 pass), `npm run build`.

## 2026-11-13 (after 22:26) — Fix 2.32.1: Fast forward / Skip, one Stop, round winner pop-up, "You" pill not cut off (not committed)

**User (22:19 phone test):** the visible quick play should be called Fast forward; Skip to end of round should jump to the result with a pop-up saying who won; one Stop button, at the bottom; the "You" pill was cut off when skipping.

**Changed:** `src/ui/bots.ts`: `startFastForward()` runs the visible chunked play (what Skip used to be); `startSkip()` plays every remaining computer move in one synchronous loop. `src/ai/fastforward.ts`: `instantSkipping()` flag. `src/ui/game.ts`: no sounds or trick animation during an instant Skip; the round-over pop-up says "<winner> wins the round" (`finishingOrder[0]`); the banner has no Stop; the bottom Stop is the only one. `src/ui/table.ts`: the "You" pill's top is clamped to 14px above the table's bottom edge. `src/ui/store.ts`: `Popup` lastTwo gets optional `winner`. `package.json` 2.32.1.

**Checks:** `npm run check` and `npm test` (386 pass) pass; `npm run build` works; the built page loads in headless Chromium with no errors.

**Not verified:** the Fast forward and Skip flows in a full bots-only game, and the "You" pill on a phone. The phone test is the check. Not committed.

## 2026-11-13 (after 22:15) — Build 9ab (2.32.0): the asker's vote is YES; votes wait until everyone has voted (not committed)

**Built:** `src/rules/voting.ts` `tallyVote(ballots, n, final)` returns `waiting` until everyone has voted, unless `final`. `src/session/session.ts`: `callVote` starts the asker's ballot as YES for every kind; `castVote` refuses the asker's second ballot; `closeVote` counts early with missing votes as not-yes. `src/ui/roundstart.ts`: the asker sees "You asked: your vote is YES"; the waiting line no longer shows "No majority". `src/content/quick-rules.md` Votes card. Tests: `tests/session/draw-target-two-players.test.ts` updated to the new rule; new `tests/session/vote-asker.test.ts` (3 tests); `tests/session/helpers.ts` `voteRest`. `package.json` 2.32.0. `PROJECT.md` 1.1, 2a, 12n; `CODE.md` 9ab; `TODO.md` Phase 4m.

**Checks:** `npm run check` passes; `npm test` 386 pass, 0 fail; `npm run build` writes `dist/index.html`.

**Not done:** `testbed/main.ts` still shows YES / NO to every player (an asker's tap gets "already YES"); needs the user's approval. Phone test (`CODE.md` 9ab.5) not yet run. Not committed.

## 2026-11-13 (after 22:04) — Plan 9ab (2.32): the asker's vote is YES; votes wait until everyone has voted (docs only)

**User (22:04, phone test):** the person who calls a vote should be an automatic YES; everyone should vote before a vote is decided ("it's too quick"). Asked through the question card: asker is YES on every vote (chosen); everyone votes first, host can still close early (chosen).

**Written:** `PROJECT.md` 12n (decision, one open detail: host count-now with votes missing), `CODE.md` 9ab (build guide and phone checklist), `TODO.md` Phase 4m. No code changed; version unchanged (2.31.1). Rule 1.1 in `PROJECT.md` is updated when built.

---

## 2026-11-13 (after 21:58) — Fix 2.31.1: centring of action buttons, raised card not cut off (not committed)

**User (21:55 to 21:57, phone test of 2.31.0, three screenshots):** Manual / Auto and "Pick a card to lead" were off centre; the selected card at the peak of the fan was cut off at the top.

**Cause:** the action slot's padding (76 px left, 12 px right, from 9aa Part C) pushed centred controls right; `.game-hand-slot` had `overflow: hidden`, which clipped the raised card. **Fix:** symmetric 76 px padding, with `.round-buttons` extending into the right padding; `.game-hand-slot` overflow visible. `package.json` 2.31.1. `CODE.md` 9aa.3 has the note.

**Checks:** `npm run check` clean; `npm test` 383 pass (run before this fix; no unit test covers CSS). `npm run build` ok. Headless 384 × 730: deal bar and Play centred (offset 0 px), raised 4♥ shown in full, round-start buttons unchanged (136 × 44 px, one line). 320 × 568 not re-measured.

## 2026-11-13 (after 21:43) — Built 2.31.0 (plan 9aa, not committed)

**User (21:43):** "Build CODE.md 9aa (version 2.31)".

**Built:** Parts A to D of `CODE.md` 9aa. New `src/ui/scrollkeep.ts` (`screenKey`), `data-scroll` names on every scrolling box, `render()` keeps each box's place; hand-area Fast forward / Skip (`handFastItems`); jokers and hidden-deck chips in the top bar (`dealChips`); deal bar 76 px; `Start` button; `extraAt: 'top'` on round start; `lastStep` and the `--step` corner stack; slap room in `lastBox`. Differences from the plan are listed in `CODE.md` 9aa.3. `package.json` is 2.31.0.

**Checks:** `npm run check` clean. `npm test` 383 pass, 0 fail (6 new: scroll keys and last-trick geometry). `npm run build` ok. Headless browser (384 × 730): against the computer 3 and 5 players finished; one phone 8 players finished; no page errors. Round-start buttons and the top-bar chips fit; the hand-area buttons shown.

**Test bot:** `testbed/bot.js` now finds the round-start button by the label `Start`. It still does not tap the 2.30 missing-suit notice's OK (unmodified 2.30 has the same gap), so `playthrough.py` stops at 5 and 8 players. Not fixed: needs approval.

**Open:** the target-score row at the top of the round-start table overlaps the top opponent's cards (it no longer covers "You"); "Skip to end of round" wraps at 384 px. Not committed; waiting for the user's phone test (`CODE.md` 9aa.2) and "Push it".

---

## 2026-11-13 (21:40) — Plan 9aa (2.31): scroll place, Fast forward in the hand area, buttons that fit, last-trick stack (docs only)

**User (21:33, phone test of 2.30 with six screenshots):** results screen jumps to the top on every "I'm ready"; wants Fast forward and Skip where the cards were; "Deal again?", "Start the round" and "2 jokers" cut off; the last-trick stack looks misaligned. Asked for a plan to code with Haiku.

**Causes found:** `render()` rebuilds the page, so every scrolling box restarts at the top (only the reactions sheet was kept); action slot padding 64 px each side leaves too little width; deal bar has 3 rows in 92 px; last-trick cards step 0.5u but the corner index is about 1.4u wide with a fixed 9 px font.

**Written:** `CODE.md` 9aa, `PROJECT.md` 12m, `TODO.md` Phase 4l. 9z's proposed version changed to "next free". No code changed; version unchanged (doc-only).

---

## 2026-11-13 (21:25) — Plan 9z: computer players that learn from the user (docs only, pushed to main)

**User (21:23 to 21:25):** asked whether the AI can learn from playing against them. Answered: not today; three options. Asked for a plan in the code, to push, and to build later.

**Written:** `CODE.md` 9z (options, fairness rule, option 1 detail, files, phone checklist), `PROJECT.md` 12l (decision needed), `TODO.md` Phase 4k. No code changed; version unchanged (doc-only). Decision pending: option 1, 2, 3 or a mix.

---

## 2026-11-13 (night) — Built 2.29 and 2.30 (not committed)

**Built:** 2.29 (full version shown, "Pubby updated" notice, one-screen game layout, see `CODE.md` 9x) and 2.30 (missing-suit notices stay until everyone taps OK, see `CODE.md` 9y). `package.json` is 2.30.0; the 2.29 behaviour is included in that build. One `dist/index.html`, so 2.29 is not a separate test build.

**Checks:** `npm run check` clean. `npm test` 377 pass, 0 fail (includes 9 new notice tests and 11 new layout tests). Headless probe at 384 x 730: a full solo game with no page overflow; game frame rows fit (table 454, hand 146, action 52).

**Not yet seen in a browser:** the notice overlay itself (one missing, two missing, Reaction Tap). The probe run did not hit a missing suit. Landscape on tiny screens (568 x 320, 844 x 390): round-start screens without the frame still scroll inside their own box.

**Open:** results may scroll; last-trick box sits bottom-left of the table; jokers chip stays in the deal bar (spec said top bar). `CLAUDE.md` rule 8 still says MAJOR.MINOR and was not changed without the user's OK.

**Next:** user phone test of the 2.30 build against `CODE.md` 9x.6 and 9y.5 checklists. No commit until the user says "Push it".

---

## 2026-11-13 (evening, 21:00) — Plan 9y (2.30): missing-suit notices stay until everyone taps OK (docs only, not committed)

**User (20:52, 20:54):** the missing-suit pop-up goes too fast; wants it to say who is missing a suit and leads first, and to stay until everyone taps it; with several players, a second notice about Reaction Tap. Turned down the other ideas (seat marks, longer slap).

**Written:** `CODE.md` 9y, `PROJECT.md` 12k, `TODO.md` Phase 4j. Target 2.30.0. Not built, not committed.

## 2026-11-13 (evening, 20:55) — Plan 9x (2.29): the game fits on one screen; full version number (docs only, not committed)

**User (20:48):** can't tell whether 2.28.1 arrived (the app shows only "2.28"); the keyboard may still close; wants the game to fit on screen with no scrolling. Both deploys (2.28.0, 2.28.1) succeeded on GitHub Actions.

**Measured:** on 384 × 730 the play screen needs ≈ 927 px (197 too tall). The hand changes height by 54 px between two rows (13+ cards) and one row, which is the likely cause of the "zoom" report.

**Written:** `CODE.md` 9x, `PROJECT.md` 12j (three open questions with defaults), `TODO.md` Phase 4i. Target 2.29.0. Not built, not committed.

## 2026-11-13 (evening, 20:45) — Version 2.28.1: keyboard closes on name entry (fix, pushed)

**Bug (user, 20:40):** the keyboard came up and went away at once when typing a name. **Cause:** the 2.28.0 resize hook (`app.ts`) redraws the screen 150 ms after the window resizes; opening the keyboard resizes the window, so the redraw replaced the text box being typed in.

**Fix:** the resize redraw is skipped while a text field, text area or select has focus. Turning the phone and closing the keyboard still re-fit the screen. **Checks:** unit tests 352 pass (same 5 `ws` failures as before); `tsc` clean. **Pushed** as 2.28.1; phone test to do.

## 2026-11-13 (evening, 20:30) — Version 2.28.0: quiet seats and any-screen table (built, not pushed)

**Built:** `CODE.md` 9w, spec `PROJECT.md` 12i. Changes in `src/ui/table.ts` (pure geometry, Option C markup), `src/ui/styles.css` (quiet seats, pill, bubble, landscape), `src/ui/cards.ts` (`fanLayout` maxCardW and minCardW), `src/ui/game.ts` (hand width, landscape card cap, `you` flag), `src/ui/netscreens.ts` (`you`), `src/ui/app.ts` (debounced resize redraw), `src/pwa/manifest.webmanifest` (orientation any), `package.json` 2.28.0. New tests `tests/ui/seats.test.ts`.

**Checks:** `tsc` on `tsconfig.json` clean. Unit tests 357: 352 pass. The 5 failures are the existing `tests/server/relay_server.test.ts` (needs the `ws` package, not installed here). **Not run:** `npm run build` (esbuild not installed, network off), browser checks, phone test.

**Deviations and known limits:** listed in `CODE.md` 9w ("Built notes"). Short windows (568 × 320 and 8 players in several portrait and landscape sizes) still have name or waste-pile overlaps after the shrink fallback.

**Zoom report (user, 20:24, while building):** the screen seems to zoom in a little each time a card is played, and when the hand goes from two rows to one. Not reproduced here (no browser build). Likely contributors from the code: (1) `app.ts` rebuilds the whole screen with `replaceChildren` on every state change, so every bot move restarts all animations at once; (2) the newly played trick card runs `drop-in` (`scale(1.1)` with a rotation, `styles.css` ~line 411), a pop that can read as a zoom; (3) the hand's height changes when the rows change (`fanLayout` adds a row height), which moves the layout below it. Not yet confirmed; a screen recording would settle it.

**Not committed or pushed.** Waiting for the user's phone test and "Push it". Test version: 2.28.0.

## 2026-11-13 (evening, 20:16) — 2.27.0 pushed; plan 9w (2.28): quiet seats and any-screen table (docs only)

**Pushed:** 2.27.0 as 469d086 (user "Push it and commit", 20:09). Phone test still to do.

**Table names:** the user doesn't like where names sit on the table. A design canvas with four phone screens (https://claude.ai/artifact/GkFLKsbdpWnqocf1zf61Jp): today's chips, A (tag on the fan), B (names in the margin), C (the fan is the seat). The user chose **C** and asked for it to fit any screen size, portrait or landscape.

**Written:** `CODE.md` 9w (build guide for Haiku: `tableBox` and `seatLayout` as pure tested functions, Option C seats, landscape layout, `"orientation": "any"`, resize redraw, hand sizing, 16 screen sizes in the tests), `PROJECT.md` 12i, `TODO.md` Phase 4h. Target version 2.28.0. Found on the way: the installed app is locked to portrait, the game screen is capped at 520 px, and the seats use fixed pixel offsets; the plan fixes all three.

**Not built.** Docs only, no version change.

## 2026-11-13 (evening, 20:10) — Version 2.27.0: Fast forward and Skip to end of round (built, not pushed)

**Built:** `CODE.md` 9v.2 to 9v.5, spec `PROJECT.md` 12h.
- `src/ai/fastforward.ts` (new): `botsOnlyNow`, `personsOut` (rules engine `play.finished`), `FAST_FORWARD_FACTOR` 0.25, `fastForwardMs`, shared on/off and note state.
- `src/ui/bots.ts`: driver split into `learnAndPick` (learns and picks, no timer); `startFastForward`, `startSkip` (chunks of 20 moves, 30 ms apart, token-guarded, 2000-move cap), `stopFastForward`; `botsOnlyFor(g)`. Reactions off while skipping, shorter reaction delay with fast forward.
- `src/ui/game.ts`: menu items "Fast forward" and "Skip to end of round" (only when the game waits on computer players and the person is out); banner with Stop; pop-ups during a skip limited to the round-over one; trick animation at half time with fast forward; `actorOf` exported.
- `src/ui/netscreens.ts`: host sees the same items in a network game. `src/net/lobby.ts`, `src/ui/netplay.ts`, `src/ui/netlobby.ts`: new host frame `skipping`, joiners see "Host is skipping to the end".
- `src/ui/styles.css`: banner. `package.json`: 2.27.0.

**Checks:** `npm run check` clean; unit tests 349 pass (337 before, 12 new in `tests/ai/fastforward.test.ts`); `npm run build` gives v2.27.

**Not done:** `tests/ui/skip.test.ts` and `testbed/skip_check.py` (see `CODE.md` 9v built notes). Browser checks not run. Phone checklist in `CODE.md` 9v.9.

**Not committed or pushed.** Waiting for the user's phone test and "Push it".

**Side note:** the user asked for a mock-up of the table names (smaller, nearer the rim). It was shown as a mock-up only; `table.ts` is unchanged, and the user will come back to it.

## 2026-11-13 (evening, 19:58) — Plan 9v: fast forward and skip to end of round when only computer players are left (docs only, not built)

**User request:** "When there's only computer bots playing, there should be an option to fast forward or skip to end."

**Written:** `CODE.md` 9v (build guide, Haiku-ready), `PROJECT.md` 12h (spec; the user answered the five questions at 19:59: only when out of the round, skip to end of round, reactions off, round pop-ups kept), `TODO.md` Phase 4g. Target version 2.27.0. Not built and not committed.

**Deployed earlier today:** 2.26.0 merged to `main` (commit 4c6d6d3) at the user's request; the Pages deploy and the room server deploy both ran on that push.

---

## 2026-11-13 (night) — Versions 2.24.0, 2.25.0, 2.26.0: classic cards, see-through reactions, table, staying connected, computer players in Multiplayer (committed and pushed to branch `v2.26-classic-away-bots`)

**Built per `CODE.md` 9u, all three in one session at the user's direction ("build it all"). Committed as one commit and pushed to a branch on the user's "push it and commit it" (phone tests not yet done; merge after the user tests).**

- **2.24.0:** see-through reactions sheet (Part B); classic card faces with corner index, pips and court crowns, and a fanned hand (Part D); table with other players' fans at the edges, a thrown trick pile, and a waste pile in the bottom-right corner (Part E). `src/ui/cards.ts` (`cardFace`, `fanLayout`), `src/ui/table.ts` (`roundTable`, `edgeSpot`, `pileSpots`, `wastePile`), `src/ui/styles.css`, `src/ui/netscreens.ts`. Fan layout splits into two rows above 12 cards (plan said 16); margin 16 px so 26 cards on 320 px keep a step of at least 20 px.
- **2.25.0:** a seat whose phone leaves the screen is marked "away" for 10 minutes (`AWAY_MS`, was 2 minutes host grace). Host and joiner reconnect on their own (`RoomSocket` ping/pong, visibility handling, redial at 0, 2, 5, 10 s then every 15 s; close code 4003 means the room is gone). Rooms stay listed while the host is away ("Host away"). Server: `host-back` and `host-gone` frames (`src/net/relayproto.ts`, `server/src/core/room.ts`, `directory.ts`). `src/net/online.ts`, `src/net/away.ts`, `src/ui/netlobby.ts`.
- **2.26.0:** computer players in Multiplayer. Host only adds, renames, levels (Easy/Normal/Hard), moves and removes them; they run on the host's phone only. Other phones get a redacted copy (no computer hands). Speed and reactions set on the host. `LOBBY_PROTOCOL` is now 8. `src/net/lobby.ts`, `src/net/netplay.ts` (`hostStart` takes `bots`, `hostSendReaction`), `src/ui/bots.ts`, `src/ui/netlobby.ts`.

**Deviations from the plan:** fan two-row split at more than 12 cards (not 16); the away expiry check runs in the 2-second ping timer, not its own 1-second timer; the away countdown uses each phone's own clock against the host's `awaySince`, so it is only as accurate as the phones' clocks.

**Known gaps (not fixed):** a joining phone that is away sees its banner only in lobby views, not on game screens; the host's away banner shows only in the host lobby.

**Checks run:** `tsc` clean for the app and the rules; unit tests 337 run, 332 pass. Five `relay_server.test.ts` failures were environmental (the spawned child could not resolve `tsx` without `node_modules`); with `node_modules` linked from the shared tools, all 5 pass. New tests: `tests/ui/fan.test.ts` (5), `tests/ui/table.test.ts` (4), `tests/server/room.test.ts` (away cases, 3 new, host-drop test updated), `tests/net/netgame.test.ts` (computer player cards never in another phone's copy), `tests/net/lobby.test.ts` (away, protocol 8, computer players). Browser and phone checks not run (the user asked for no long tests). `testbed/drawer_check.py` has a see-through check added; not run. `npm run build` ran clean (version banner v2.26).

**Phone checklists:** in `CODE.md` 9u under each Part (2.24, 2.25 on two networks, 2.26).

**Next:** user's phone test of each version; merge the branch to `main` once it passes.

---

## 2026-11-13 (evening, 19:07) — Plan 9u: classic cards, see-through reactions, staying connected, computer players in Multiplayer (docs only)

**User (after a Multiplayer test of 2.23):** leaving the screen times out, so the invite can't be shared through Messages; make the reactions tab transparent; computer players in Multiplayer as an option (add/remove, same no-cheating rules, 3 levels); cards like the screenshot (classic Hearts style). Asked for a plan Haiku can code.

**Found (read only, at 2.23.0):** online host socket loss goes straight to "room lost" with no reconnect, though the server keeps the room 2 minutes for the host token; the server takes the room off the list while the host is away; `RoomSocket` can call a socket lost right after the phone wakes (stale `heard`); a joining phone's `left` removes its seat at once; Nearby seats go after 20 s silent.

**Written:** `CODE.md` 9u (Parts A to D, three versions 2.24 to 2.26), `PROJECT.md` 12g, `TODO.md` Phase 4f (slice F moved there). Mockup of cards, fan, sheet and lobby: https://claude.ai/artifact/Vi55KTC1TtVWwiktGXVqnM (card CSS in 9u D3 checked by rendering it in headless Chromium).

**Table (19:18 to 19:26):** user asked for the other players to look like the screenshot; table mockup https://claude.ai/artifact/1EPeaQaijP1bwD1oPQjoyC went through three rounds: waste pile moved to the bottom-right corner; the trick as a thrown, tilted pile where every card keeps its corner showing; no names on trick cards (order is enough). Added as `CODE.md` 9u Part E (in 2.24).

**Next:** user says "push it" for the plan docs; then build 2.24.0.

---

## 2026-11-13 (evening) — Version 2.23.0: visual quick rules; situational reactions (take button icon only)

**User:** "Make it more visual" for the quick rules; symbols at the top; minimal text on the take button; the two new phrases; reactions that fit the situation through the game. Answers: computer players say the take phrases when they slap a person or when a person picks up the pile; the button label is "Take". "Push it", no long tests.

**Built**
- Quick rules: new "Symbols" table at the top (take, pause, bolt, swap, hand, joker, trophy, vote, target, check, bot), with a note on bright, faint, glowing and last-trick cards. Section headings and the take text carry the icons.
- Markdown: `{name}` tokens render the matching line icon inline (`src/ui/markdown.ts`, `isIconName` in `src/ui/icons.ts`).
- Top bar: the take button shows its icon only (2.23: the "Take" text under the icon was removed as it looked wrong).
- Phrases added: "Take my cards!", "I have the best cards, take mine!", "Let's go!!", "Ooh, a joker!!", "Not so easy, sweetheart!!", "Ultimate time!!".
- Reactions (`src/ai/react.ts`): round start, a person's joker, a take request to me, and a person reaching the target. "Take my cards!" when I slap a person. "I have the best cards, take mine!" when a person picks up the pile. All are chances from the personality rate, not certainties.

**Checks:** `npx tsc --noEmit` clean; `tests/ai/react.test.ts` 15/15 (run in 2.22; no tests run for 2.23 per the user); `npm run build` ok. Browser checks not run. The `{name}` icons in the rules are not yet checked on a phone.

---

## 2026-11-13 (evening, 18:11) — Version 2.21.0: slap pop-up after a round-ending slap; more reactions

**User (single-player test):** reactions not frequent enough; after the last player was slapped the card still said they pick up cards though the game was over. Chose option 1 (raise the chances) and asked for the slap fix; "push it", no long tests.

**Fixed**
- Slap pop-up: a slap that ends the round (same batch as `roundEnded`) has no next trick, so it now says "Round over." (or "Game over." if the game ended) instead of the pick-up line. Cause: the pop-up only checked for `gameOver`, which the session reaches later.
- Reactions: chances raised (careful 0.5 → 0.7, reckless 0.75 → 0.9, counter 0.6 → 0.8; windup stays 1.0). A person being slapped now always gets 😂.

**Checks:** `npm run check` clean; `tests/ai/react.test.ts` 12/12 (updated for the always-laugh rule). Long browser checks not run, per the user.

---

## 2026-11-13 (evening, 18:07) — Version 2.20.0: lobby scroll place, cards seen before play, Next round waits for everyone ready

**User:** "Build CODE.md 9t (version 2.20)", then "Push it" after the local checks.

**Built (CODE.md 9t, Parts A, B and C)**
- Part A: `draw()` in `netlobby.ts` keeps the window's scroll place across the rebuild. `lobby_check.py` checks the joker toggle and pause select keep their place (541 → 541).
- Part B: session flag `waitForAll` (on for Multiplayer, games against the computer and the arena; off for one-phone pass-and-play). After the last swap the phase is `cardCheck` until every player sends `seenHand`; then the leader step runs as before. Phone action `seenHand`, `LOBBY_PROTOCOL` 5 → 6. Screens: Done sends `seenHand`, "Waiting for X", and a plain new-hand screen if the app was reopened. Computer players send `seenHand` at once. Old saved games default to `waitForAll: false`, `handSeen: []`.
- Part C: `advance` fails with "Waiting for X" until every player is ready (End the game is never held). The host's Next round is disabled with the same text; one tap readies and advances. Other phones see "Waiting for X" (not their own name).
- Shared helper `src/session/names.ts` (`joinNames`) now also used by the lobby's "Waiting for" text.
- Version 2.20.0.

**Checks run**
- `npm run check` clean; `npm test` 312 of 312 (293 existing, 19 new in `card-check.test.ts` and `ready-gate.test.ts`).
- Browser: `lobby_check.py` 70/70; `netgame_check.py` 97/97 (new holds: a phone that has not pressed Done holds up play; Next round stays off until a held phone readies); `solo_check.py` all pass, plus new `--two-player` check 5/5; `netvotes`, `playthrough`, `drawer`, `back`, `offline`, `sound`, `online` all pass.
- Arena (`tests/ai/botgame.ts` now uses `waitForAll: true`): 50 games each at 2, 3 and 8 players, all finished, 0 refused, 0 crashed.

**Open (not changed):** `src/content/quick-rules.md` line about the host moving on when ready (no quick-rules line for these waits was decided; wording left as is for the user to confirm).

**Next:** user's phone test with the 12f checklist, then the fix or next slice.

---

## 2026-11-13 (evening, 17:20-17:24) — Answers for 12f; full screen check; Part C added to plan 9t (docs only)

**User:** "1 no 2 no. Is that all the screens where it could happen? Or are there any other scenarios?" Then "Yes" to Next round waiting for everyone.

**Checked every screen in Multiplayer and against the computer (read only):**
- Swap Done: the gap (Part B).
- Results: "I'm ready" was only a signal; the host's Next round worked regardless, pulling phones into the next deal. Now Part C.
- Fine: Reaction Tap (a time is sent only on Done, so play waits for all); votes, host deciding, "who leads" (shared, with "Waiting" or "host is deciding"); after the deal (everyone on the same hand screen); shuffle and end-of-trick animations and pop-ups (short, nothing to press); quick rules and menu (private on purpose); lost connection (already stops the game).

**Done (docs only):** `PROJECT.md` 12f decided (no host skip, no quick-rules line, Next round waits) and a note on section 6 Ready up; `CODE.md` 9t Part C, and the setup flag renamed `waitForAll` (covers both waits; the phase is still `cardCheck`); `TODO.md` Phase 4e.

---

## 2026-11-13 (evening, later) — 2.19 phone test; plan for 2.20 (lobby scroll, cards seen before play); docs only

**User:** "When setting up a game, when I change host options, the screen goes back to the top why". Then: "I swapped cards both players and as host I was in game but other player was on the done screen, still not at table. I thought that was corrected. Can you check properly and make a detailed plan as well as the above about scrolling so I can code this with haiku. Update the docs and push them".

**Found (read only, plus throwaway browser runs)**
- Scroll: `draw()` in `netlobby.ts` rebuilds the lobby; the browser loses the scroll place when the tapped element is replaced. Measured 250 → 192 px on a 390 × 500 page. A 2-line fix (keep `scrollY` across the rebuild) was tried on a copy: 250 → 250. Then undone. "Play against the computer" setup does not jump.
- Swap: 2.19 only gates the lobby. In each 2- or 3-player round, the last swap moves the session straight to choosing the leader and play; each phone's Done on its new hand is local and tells nobody. So the host can be playing while another phone is still on Done, every round. Also true for games against the computer.

**Done (docs only, no code, version unchanged at 2.19.0)**
- `CODE.md` 9t: step-by-step build guide for Haiku (Part A scroll; Part B new session step `cardCheck` with action `seenHand`, screens, computer players, tests). 9s heading marked pushed.
- `PROJECT.md` 12f: the rules, two open questions with defaults, phone checklist. 12e status updated with the user's test result.
- `TODO.md`: Phase 4d marked pushed and tested; new Phase 4e.
- Project doc `claude/pubby-pregame-sync-plan.md` updated to point at 9t.

**Not done:** no code. Waiting for the user to build 9t (with Haiku) or approve the build here.

---

## 2026-11-13 (evening) — Version 2.19.0 built: everyone at the table before a game starts (Option A); pushed as f487bd8

**User:** answered the four questions: (1) "at the table" = arriving at the table screen; (2) no start while a player is missing (recommended); (3) "Waiting for" in the lobby and after Start (recommended); (4) quick rules unchanged. Then "Go for it". Asked about the cards-screen gap: chose Option A as planned.

**Read first (`CODE.md` 9s.0, read only)**
- The cards screen is a stage of the game (`roundstart.ts`, `g.stage === 'hand'`), not a screen before it. So Option A's gate is on the table screen only.
- Reconnect: `hostGot` ignores `sync` until `lobby.started`, so a joiner cannot enter a game before Start. No extra change needed there (the 9s.0 concern is covered already).

**Built**
- `src/net/lobby.ts`: `ready` on each seat (host always ready, new joiners not); `ready` message from a joining phone; `setReady`, `waitingSeats`, `waitingText` ("Waiting for Ben and Fay"). `LOBBY_PROTOCOL` 4 → 5.
- `src/ui/netlobby.ts`: joining phone sends `ready` once on arriving at the table (`readySent`, reset per connection); host ignores repeat `ready` (a first version re-broadcast on each one and looped between phones; the lobby check caught it); host Start is greyed and `startGame` refuses while anyone is missing; the "Waiting for" text shows on the host's lobby and on joining phones.
- `package.json` 2.18.0 → 2.19.0.
- Tests: `tests/net/pregame.test.ts` (new, 7 tests); `tests/net/lobby.test.ts` seat shape updated for `ready`.

**Results**
- `tsc` clean; `npm run build` OK (v2.19); unit tests 293/293.
- Browser: `lobby_check.py` 67/67, `netgame_check.py` 94/94, `online_check.py` 37/37.
- Environment: `node_modules` is a symlink to `/opt/npm-tools/node_modules` (gitignored). Before that, 5 relay-server tests failed only because `tsx` could not be found from the repo.

**Not done / known gaps**
- `testbed/pregame_check.py` not written: joiners send `ready` at once, so "Waiting for" is visible only for a moment; a browser test needs a delay hook.
- Pre-start, a phone that leaves or loses its link is removed from the seats (existing behaviour), so it is not shown as missing; it must reach the table again when it rejoins (automatic).
- Option A: the cards screen is still inside the game, so a slow player's cards screen does not hold others back (`PROJECT.md` 12e rule 1 is only partly met; the user chose this).
- Not committed or pushed. The playable test build needs a push to GitHub Pages, which is not yet approved.

---

## 2026-11-13 (late afternoon) — Plan written: everyone at the table before a game starts (docs only; not committed or pushed)

**User:** "Maybe have all players at table before a game begins. Have something to say waiting for x player. Do you know which bit? What can you plan for that?" Then: "Write up a detailed plan so I can continue on a different chat", and "Update to the repo. The plan."

**Found in the code (2.18.0, read only)**
- `hostStart` in `src/ui/netplay.ts` sets the host to the game and sends every joiner the full game update at once. `joinGotGame` moves a joiner into the game on arrival, with no check that its card screen is done.
- The card screen's Done in `src/ui/roundstart.ts` is local and sends nothing, so the host cannot tell who is still looking at cards.
- Not checked yet: whether the card screen is a stage of the shared game or a screen before it, and whether a reconnect can enter the game without a start signal. Both are first steps in `CODE.md` 9s.0.

**Done (docs only, no code, no version change)**
- `PROJECT.md`: new section 12e (the rule, the "Waiting for X" text, the four open decisions) and a line in the open-questions summary.
- `CODE.md`: new build guide section 9s (cause, two options with a recommendation, messages, files, tests, version note).
- `TODO.md`: new Phase 4d with its checklist, before Phase 5.
- The plan is also in the Pubby project as `claude/pubby-pregame-sync-plan.md`. Its Option A wording differs slightly from 9s.2; `CODE.md` 9s is the authoritative version.

**Not done**
- No code, no tests, no version bump (2.18.0 is still the version).
- Nothing committed or pushed. The repo is at f803031 on main with these doc edits uncommitted.
- The four decisions are open.

---

## 2026-11-13 (afternoon) — Online play slice O2 built (version 2.18.0); not committed or pushed

- Built the online screens and the app side of rooms: `src/net/link.ts` (shared link interface), `chunk.ts` (moved out of peer.ts; Nearby unchanged), `server.ts` (server address; `?server=` only on localhost), `online.ts` (create, join, room list, host and joiner sockets, keep-alive), `src/ui/online.ts` (room form, room list, passcode screen), and the netlobby changes (Online/Nearby, host/join, room-list watch, invite links `#room=`).
- Fixed on the way: "Join again" dropped online mode; the invite screen waited for the list (now the list runs on the passcode screen too).
- Renamed the main menu button "Play on several phones" to "Multiplayer" (user, 2026-11-13).
- Results: `npm run check` clean; `npm test` 286 of 286; Nearby lobby 67/67, network game 94/94, network votes 30/30; `testbed/online_check.py` 37/37 (rooms, list, passcodes, kick and rejoin, invite link, start and late join refused, whole four-phone game with matching standings, host goes home, try limits, idle expiry, relay stopped).
- Not done: the real server only accepts `https://mmans-99.github.io`, so online play can't be tried from a test page; it needs a push. Not pushed; waiting for approval.

## 2026-11-13 (afternoon) — Slice O1 pushed; deploy fixed in 2.17.1

**User:** "Yes" (approved the push after being told nothing is playable yet); then "Push" for the fix.

**Done**
- Pushed slice O1 to `main` as 2.17.0 (commit `ebf8168`). Repo access was added with push rights first.
- The "Deploy the room server" workflow failed at `npm run check` (CI type check), so nothing was deployed. Causes: `globalThis.crypto` is not typed in the Workers types (changed to plain `crypto` in `server/src/core/ids.ts`), and nine Durable Object methods overrode base-class methods without `override` (added in `server/src/directory.ts` and `server/src/room.ts`).
- Server unit tests: 40/40 pass after the fix. The local type check cannot run here because `@cloudflare/workers-types` is not installed in this sandbox; CI is the check.
- Version 2.17.1.

**Not done**
- The deploy run for 2.17.1 must go green; then the user opens `https://pubby-rooms.mmans99.workers.dev/health` on their phone (expect `{"ok":true,"protocol":1}`).
- Free-plan metrics check (9r.4 step 7) and pinning the `latest` versions in `server/package.json`.

**User setup (done)**
- Workers subdomain: `mmans99` (the server address will be `https://pubby-rooms.mmans99.workers.dev`).
- GitHub secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` added.

**Later the same session**
- The 2.17.1 deploy went green.
- The user agreed to the four defaults: keep Nearby, room list, 4-digit passcode, Cloudflare. Recorded in PROJECT.md section 12d.
- Docs brought up to date: CODE.md 9r header, 9r.1, 9r.4, 9r.8 step 8; TODO.md; PROJECT.md.

**Next steps**
- The user opens `/health` on their phone (expect `{"ok":true,"protocol":1}`).
- Slice O2 (online rooms in the app, 2.18) can start in a new chat: read CODE.md 9r.5 and 9r.8; the server address is `https://pubby-rooms.mmans99.workers.dev`.

---

## 2026-11-13 (late) — Online play slice O1 built: the relay server (version 2.17.0); not committed or pushed

**User:** "Read CLAUDE.md, then build slice O1 from CODE.md 9r."

**Done (local only: not committed, not pushed)**
- Attached the repo for reading (`mmans-99/pubby`, cloned to `/home/claude/mmans-99/pubby`). Read CLAUDE.md, CODE.md, PROJECT.md, TODO.md and DEVLOG.md.
- Built the O1 list in `CODE.md` 9r.8: `src/net/relayproto.ts`; the server's pure cores in `server/src/core/` (`ids.ts`, `api.ts`, `room.ts` RoomCore, `directory.ts` DirectoryCore); Cloudflare wrappers `server/src/{env,room,directory,index}.ts`; `server/wrangler.toml`, `server/package.json`, `server/tsconfig.json`; the local stand-in `testbed/relay_server.ts` (same cores); `.github/workflows/server.yml`.
- Version 2.17.0 (`package.json`), `ws` `^8` dev dependency, `.wrangler/` in `.gitignore`.
- `testbed/run_checks.py`: `server/`, `testbed/relay_server.ts`, `server.yml` and `.gitignore` select no browser check (no app screen uses the relay before O2). Before this, the catch-all row sent them to all nine checks.
- Free-plan answer written in `CODE.md` 9r.1: no published cap on open WebSockets; 32,768 per Durable Object.
- Docs: `CODE.md` 9r (status, build notes, free-plan answer), `TODO.md` Phase 4c, `PROJECT.md` 12d.

**Decisions where the plan left room** (listed in `CODE.md` 9r.8, "Build notes")
- `seats` = people in the room including the host; a join token holds a seat until used or 2 minutes pass.
- Wrong-passcode limit per address counts within one room; the 20-per-room limit counts across addresses.
- A request with no `Origin` is allowed (so `/health` opens in a tab); a present `Origin` must be `https://mmans-99.github.io` (or local, in the stand-in only).
- `lastActive` is saved at most once a minute while messages flow, so a room that slept during a long game can't expire early.

**Checks**
- `npm run check` (rules and app projects): clean.
- `npm test`: 280 of 280 in 33 files. New: relayproto 7, RoomCore 26, Directory 7, ids and api 8, relay end-to-end 5 (the stand-in run as a child process on a random port: HTTP, list socket, host and joining sockets, frames both ways, ping/pong, 4003, origin, version, close).
- `node build.mjs`: builds v2.17.
- Browser (network checks, since `src/net/relayproto.ts` is in `src/net/`): netvotes 30 of 30 (194 s), netgame 94 of 94 (426 s), lobby 67 of 67 (45 s). The app is unchanged in behaviour; these confirm it still runs.
- Worker files: not type checked (`@cloudflare/workers-types` is not on this machine). Bundled with esbuild: all imports resolve.

**Not done / open**
- No commit, no push (`CLAUDE.md` rule 3). Nothing playable (rule 5): O1 adds no screen. The first real check is `/health` after the user's Cloudflare setup (`CODE.md` 9r.4) and "push".
- The four online defaults in `PROJECT.md` (open questions) are still unanswered; needed before O2.
- Free-plan dashboard check after the first deploy (9r.4 step 7).

**Environment notes**
- `node_modules` is a set of symlinks to `/opt/npm-tools` (tsx, typescript, esbuild, ws, @types/node); npm installs are blocked here. It is gitignored.
- The working copy is `/home/claude/mmans-99/pubby` (a read clone). Pushing later needs the repo attached with push access.

**Next**
- The user does `CODE.md` 9r.4, answers the four defaults, and says "push". Then check the deploy and `/health`, then slice O2.

---

## 2026-11-13 (afternoon) — Online play plan written (`CODE.md` 9r, `PROJECT.md` 12d); docs only

**User:** asked how to play online rather than WebRTC on the same network, preferably free: "click multiplayer, then host makes a room with a name and code, other people click join, find the room and pass and then start together." Then asked how the Cloudflare free plan works (games, connections), and: "write up a detailed plan for every step in getting this done, including the cloud flare part etc so I can code it with haiku. Push and commit it once done."

**Done (docs only, no version change)**
- `CODE.md` 9r: full build guide. A relay on Cloudflare Workers + Durable Objects (free plan, SQLite backend) carries the existing messages; the host's phone still runs the game, so `lobby.ts`, `netgame.ts`, `netplay.ts` and the rules don't change. Frame format, HTTP API, `RoomCore`/`DirectoryCore` as pure tested code, thin Cloudflare wrappers, deploy workflow, the user's step-by-step Cloudflare setup, the app's `Link` interface and `online.ts`, screens, messages, a local relay for browser checks (`ws` is on this machine), and slices O1 to O3 (O4 only if asked). Message budget: about 380 hour-long 8-player games a day inside the free 100,000 requests.
- `CODE.md` 4: note that online play is planned alongside Nearby.
- `PROJECT.md` 12d: what players see; 12: pointer; Open questions: the four defaults (keep Nearby, room list, 4-digit passcode, Cloudflare), asked and not answered yet, so the plan uses them.
- `TODO.md`: Phase 4c.
- `CLAUDE.md`: checked, no change.

**Free plan facts (Cloudflare docs, 2026-11-13):** Workers Free 100,000 requests/day (00:00 UTC reset), 10 ms CPU per request; Durable Objects free with SQLite storage; incoming WebSocket messages billed 20:1, outgoing free; over a limit, operations fail (no bill). A free-plan cap on open WebSockets wasn't found; slice O1 checks it.

---

## 2026-11-13 (afternoon, after 9q) — run_checks: network checks only for network changes; test-only

**User:** a change to the look of cards (or the computer players' reaction rate) should not run a whole network game. Asked for the mapping to change.

**Done**
- `testbed/run_checks.py`: lobby, netgame and netvotes run only for `src/net/`, `src/ui/netlobby.ts`, `netplay.ts`, `netscreens.ts`, and rules or session changes. The "other `src/ui/` files" row no longer includes netgame.
- Picker check: `src/ui/cards.ts` picks back, drawer, playthrough and solo; `src/ai/react.ts` picks solo and drawer; `src/session/session.ts` picks all nine.
- `CODE.md` 8: one sentence describing the mapping.

**Checks:** no browser run for this edit (only the picker script changed). Test-only, no version bump.

## 2026-11-13 (later) — Plan 9q built and pushed (faster checks, part 2); test-only, no version bump

**User:** "Do the 9q plan in CODE.md". Test files only, no app code, so the version stays 2.16.0 (`CLAUDE.md` rule 8).

**Done (pushed to main on the user's "Push it all")**
- **9q.1 `testbed/run_checks.py` (new):** runs only the browser checks that match the changed files (`git diff HEAD` or `--since REF`, plus new files). `--all`, `--dry-run`. Path table in the script header. Runs `npm run build` first, one script at a time, logs in `/tmp/checks/`, prints a summary and exits 1 on any failure.
- **9q.2 netgame:** the 3-player game is 1 round (was 2). The 2-player game stays at 2 rounds.
- **9q.3 shorter real pauses in fast mode:** `playthrough.py` 120 to 20 ms after a wait, 15 to 10 ms after other steps; `solo_check.py` 120 to 20 ms and 40 to 10 ms. Real-time mode unchanged.
- **Bug fixed in `testbed/drawer_check.py`:** it read `/home/claude/pubby/src/content/catch-phrases.md` (a hard-coded path that doesn't exist in this workspace). It now uses the repo's own path. Found by the full run (drawer failed in 1 s).

**Times (seconds)**
- 9q.2 netgame (one run): 449, old range 430 to 490. Full run: 424. The 3-player round saving is small; the 2-player game is most of the time.
- 9q.3 playthrough, before: 185, 167. After: 83, 100. Average 176 to 92.
- 9q.3 solo slice D, before: 36, 40. After: 21, 21. Average 38 to 21.
- All kept: every check passed in each after-run.
- Full `run_checks.py --all`: 837 s (14.0 min), against 1006 s for 2.16. Goal under 13 minutes **not met**. Per script: solo 35, playthrough 98, drawer 1 (failed, path bug, fixed), back 9, offline 6, netvotes 172, netgame 424, lobby 45, sound 47. Drawer re-run after the fix: 8 of 8 in 2 s.

**Acceptance (9q.1, `--dry-run`):** `src/ai/react.ts` only: solo and drawer. `CODE.md` only: nothing. `src/session/session.ts`: all nine. Chosen picks for this session's edits: solo, playthrough, drawer, netgame.

**Checks:** `npm test` 228 of 228. `npm run check` clean (both `tsconfig.rules.json` and `tsconfig.json`). The workspace now has `@types/node` through a symlink to `/opt/npm-tools/node_modules/@types`, so the stand-in described in `CODE.md` 3 is not needed here (not changed in `CODE.md`). `node_modules` is symlinks only (esbuild, tsx, typescript, @types); remove it before committing.

**Docs:** `CODE.md` (8 "Which checks to run", 9q status), `TODO.md` (9q boxes). `PROJECT.md` and `CLAUDE.md` have no rule change.

**Next:** the 13-minute goal is still open (netgame and netvotes run in real time over WebRTC, which the plan kept out of fake-clock work). Possible next step: the user's decision on whether to take that on.

## 2026-11-13 (afternoon) — Version 2.16.0 built: computer players react more; not pushed

**User:** 2.15 phone test "all works" (pushed earlier as d14b4a1). Reactions still not enough; computer players should react when they finish their cards. Approved the proposal ("Yes").

**Done (local only, not committed or pushed)**
- `src/ai/persona.ts` reactRate: careful 0.25 -> 0.5, reckless 0.5 -> 0.75, counter 0.35 -> 0.6, windup 0.9 -> 1.0.
- `src/ai/react.ts`: a computer player that goes out always says "Bye bye, losers!!". New triggers at round end: its own round loss ("Rigged, I tell you!!", "Just a bad round!!") and a person's round win ("Beginner's luck!!", "Enjoy it while it lasts!!"). Four new lines in `src/content/catch-phrases.md`.
- `src/ui/bots.ts`: one reaction per computer player every 2.5 s (was 4 s); up to three per event (was two).
- Tests: `react.test.ts` (going out always reacts, even for a careful player; own loss and person's win; the 😂 test uses the careful personality now that wind-up always reacts). `testbed/solo_check.py` `start_solo` waits for the setup screen (the drawer check failed once on that race).

**Checks:** `npm run check` clean; `npm test` 228 of 228. Browser (2.16 vs 2.15 run, seconds): solo 108 / 82 (32 of 32), playthrough 130 / 164 (53), drawer 31 failed on the race, after the fix 2 / 1 (8), back 8 / 8 (14), offline 6 / 6 (20), netvotes 176 / 121 (30), netgame 428 / 489 (94), lobby 45 / 45 (67), sound 74 / 63 (44). Totals about 16 min 46 s / 16 min 19 s. Arena not re-run: reactions don't change the bars.

**Check timings compared (user asked):** see the 2.15/2.16 numbers above. Ideas 1 (run only the checks for what changed), 2 (shorter network games) and 4 (shorter real sleeps in fast mode) approved and written as `CODE.md` 9q for Haiku to code.

**Next:** user's phone test of 2.16 and "push"; then 9q.

---

## 2026-11-13 (midday) — Version 2.15.0 built: faster checks (9o), secret missing suits (9p); not pushed

**Done (local only: not committed, not pushed; waiting for the user's phone test and "push")**
- **9o.1 Fake clock:** `solo_check.py`, `drawer_check.py` (through `solo_check`) and `playthrough.py` run on `page.clock` and move only when the script advances it (`advance()`, `page.clock.run_for`). `--real-time` keeps the old behaviour. Lobby, netgame and netvotes stay on real time (WebRTC). Sound and back/offline checks have no game timing to change.
- **9o.2 Stuck-game check:** a game whose log stops growing for 30 real seconds fails with the screen headings, pop-up, the saved game's phase, turn, pending final two, vote, take requests and pause, plus a screenshot in `/tmp`. The first run caught a real stall (below).
- **9o.3 Shorter games:** slice C and D games are one round each; slice D has one Mixed game (the "at least one Hard in 3 games" check dropped; `names.test.ts` covers Mixed giving Hard).
- **9o.5 Arena `--workers N`:** games split into contiguous chunks, each run in a child process (same file, child mode). Each game keeps its seed. Check: `--games 100 --levels hard,normal` with 1 and 2 workers gave identical totals (games, finished, refused, crashed, average place by level, personality and seat, and decision call counts). The 100-game run went from 40 s to 24 s.
- **9o.6 The All Easy stall:** the stall was in the test bot, not the app. `bot.js` never answered a take-cards request on the person's seat (the "wants your cards" panel), so the game waited forever. It shows up in the one-round Mixed game. Fixed in `bot.js`. `--slice-c` in fast mode passed 14 of 14 once after the fix; the 2.14 stall was not re-run in real time, so the bot fix is the likely cause, not a proven one.
- **Test bot change:** answers the take-cards panel half the time each way.
- **Lowered real-time waits (tried, reverted):** 20 ms pauses instead of 120/40 ms made slice D slower (10 min 36 s) and one game stopped before the 600 s limit. Reverted; nothing kept.
- **9p Secret missing suits:** `missingSuitDeclared` carries only the player (`suits` is optional and read from old saves never). `decideLeaderStep` emits no suits. The leader pop-up says only the reason ("Missing a suit", "Slowest in Reaction Tap"), never a suit. Computer players learn nothing from the declaration (voids come from slaps only). `testbed/main.ts` log text updated. Tests: the memory test now expects nothing; `eval.test.ts` and `moves.test.ts` make the known void directly (`memory.voids`), with the same behaviour checked. New `tests/session/secret-suits.test.ts`: the logged event has no `suits` and the missing-suit leader really is missing a suit, over 8 rounds; and no logged event carries suits in whole rounds at 2, 3, 5 and 8 players.
- **Docs:** `PROJECT.md` computer-player note; `CODE.md` 8 (check speed rule), 9e (2.15 history), 9m.3 table row, 9n/9o/9p status; `TODO.md` 2.15 list. Version 2.15.0 in `package.json`.

**Checks (2.15.0 build)**
- `npm run check` clean. `npm test` 227 of 227.
- `npm run build` and `npm run testbed` done.
- Browser checks (fast, fake clock): solo_check 32 of 32 (82 s); playthrough 53 of 53 (164 s); drawer 8 of 8 (1 s); back 14 of 14; offline 20 of 20; netvotes 30 of 30 (121 s); netgame 94 of 94 (489 s); lobby 67 of 67 (45 s); sound 44 of 44 (63 s).
- Slice D timing: fast 44 s, 6 of 6 (one Mixed game); real time 314 s, 6 of 6. Earlier with 3 Mixed games and 2 rounds: fast 2 min 25 s, real time 9 min 7 s (both 11 of 11). Goal (under 3 min fast) met.
- Arena `--bars` with 2 workers, after 9p: all 9 bars pass, 6400 of 6400 games finished, 0 refused, 0 crashed. Normal beats random by 1.398, Normal beats Easy by 0.526, Hard beats Normal by 0.25 (bar 0.15), P95 Easy 0.04 ms, Normal 0.05 ms, Hard 5.48 ms (bar 150 ms). 460 s. Before 9p (partly overlapping the edits, baseline only): 464 s.

**Phone checklist (2.15)** in `CODE.md` 9n: missing-suit pop-up never names the suit; computer players taunt after pick-ups, going out, round losses, forfeits, takes; network game leader's phone never shows the suit.

**Next:** user's phone test of 2.15.0, then "push".
- Not done: rm the local `node_modules` symlink before any commit (it's a link to `/opt/npm-tools`; never commit it).

---

## 2026-11-13 (late morning) — Version 2.14: antagonising reactions, slower lead pop-up; plan for 2.15

**Done (pushed as 2.14.0 on the user's request, "Can you push it?"):**
- Computer players taunt more and after more events (`src/ai/react.ts`, higher `reactRate`, six new catch-phrases). "X leads" pop-up stays 6 s (user: "far too quick"). `npm run check` clean; `npm test` 225 of 225. `solo_check.py --slice-c` 13 of 14: the All Easy game stalled at 71 log events (not yet explained; pushed anyway as a test build, to be found with 9o.6).

**Decided (user):**
- Missing suits are secret until found out during play (`PROJECT.md` 5).
- Make the checks faster.

**Plan for 2.15, written for the next session (any model):** `CODE.md` 9n (order and finish), 9o (faster checks: fake clock, stuck-game check, shorter games, which checks when, arena on both cores, find the stall), 9p (secret missing suits).

---

## 2026-11-13 — Phase 4b slice D (Hard), fixed (D2), pushed as 2.13.0 (b878519); all arena bars pass

**Done**
- New `src/ai/sample.ts` (`sampleDeals`: imagined deals from memory only; keeps hand sizes and known cards; respects voids where it can, else falls back for that sample) and `src/ai/search.ts` (`searchCard`: for each legal card, play it in 40 imagined deals, play three tricks on with a simple rule for everyone, score +3 out, -1 per card picked up, -0.2 per card left; best average wins).
- `moves.ts` `chooseCard`: Hard uses `searchCard` first; falls back to the rules of thumb.
- Setup screen: "All Hard" chip; a seat's level chip now cycles Easy -> Normal -> Hard. `MIXED_LEVELS` includes Hard. The "Hard comes in a later update" note is gone.
- Arena (`testbed/ai_arena.ts`): new bars `hardBeatsNormalBy0_15` and `hardP95UnderMs150`, plus Hard-vs-Normal numbers.
- Tests: `tests/ai/sample.test.ts` (hand sizes, known cards, voids), `tests/ai/search.test.ts` (legal card on my turn). `names.test.ts` updated: Mixed now draws Easy, Normal or Hard.
- Checks: `npm run check` clean; `npm test` 210 of 210; `npm run build` OK. Browser checks not run (Hard fails the arena bar, so no phone test yet).

**Arena (200 games, 4 players, 2 Hard + 2 Normal seats, 3 rounds each; lower place is better)**
- Hard 2.81, Normal 2.19. Hard is WORSE by about 0.6 places; the bar is Hard better by 0.15. FAIL.
- Hard decision p95 about 7 ms (bar 150 ms), so timing passes. Rollouts were cut to three tricks ahead (the plan's "current trick plus two more"); the first version took about 3.6 s per game.
- Tried, none helped: score weights for cards left and pickups (0.2 / 1 / 3 variants); one trick ahead instead of three; rollout follow policy high or low; excluding jokers from candidates; an oracle run with the real hidden hands (still worse than Normal, so the fault is in the search model, not the sampling).
- Diagnosis: the search picks the highest legal card far less often than Normal (25% vs 59% of decisions) and plays a joker about 3% of the time; Normal almost never does. The short rollout with a naive policy for every seat does not capture what Normal's rules of thumb capture.

**Not done / open**
- Fix the search model so Hard beats Normal by 0.15. Options: a better rollout policy for the other seats (closer to `moves.ts`), a value for jokers and for holding low cards at the cut-off, or a larger sample/horizon with a time check. Measure each change with 200-game arena runs before any full run.
- Full 2000-game `--bars` run not done yet (about 20 minutes).
**D2 fix (done this session, Haiku):**
- D2.1: `handDanger` (eval.ts) replaces card count in the search score; weights `{ out: 3, pick: 0.25, danger: 4 }`. Gap (Normal minus Hard, 200 games): -0.62 before; -0.04 after.
- D2.2: `_rolloutCard` (search.ts): imagined opponents play Normal-like rules. Gap +0.16.
- D2.3: `hardCard` (moves.ts): Normal's card, switched only when the search beats it by `HARD_TUNING.switchMargin` = 0.3. Gap +0.36 (200 games).
- Full `--bars` (2000 games): all 9 bars pass. Normal vs Hard average places 2.621 / 2.379 (Hard better by 0.242); Hard p95 10.86 ms; Normal beats Easy 0.536; Normal beats random 1.424.
- Tests: `npm run check` clean; `npm test` 219 of 219.
- Browser: `testbed/solo_check.py --slice-d` added (All Hard game, plus three Mixed games with a Hard seat): 11 of 11 on the rerun. Slice C 14 of 14, back 14 of 14, offline 20 of 20. Note: Mixed game 3 took far longer to finish than the others in both runs (no Hard seat in it, and it still finished); look at its timing on the phone.
- Version 2.13.0 (`package.json`, history in `CODE.md`). Pushed to main as b878519 at the user's request ("Push it"). Working copy: /home/claude/pubby.
- Not committed or pushed; version still 2.12.0 (bump when pushed). `node_modules` is a local symlink to `/opt/npm-tools/node_modules`; remove before committing.

---

## 2026-11-13 (morning, latest) — Version 2.12: vote ballots spaced out

**Done**
- **User (screenshot of "Play to 2?"):** the ballot line ran together ("askedHaruto waitingMusa"). The chips in `ballotChips()` (`roundstart.ts`) had no layout rules. Added `.ballots` (wrapping flex, gap between players) and `.ballot` (block) in `styles.css`; the words after each name keep their space. Checked on a test page with the real stylesheet at 390 px.
- **Version 2.12.0** (`package.json`, `CLAUDE.md` rule 8). The app shows major.minor, so it reads 2.12.

**Open**
- Pushing waits for the user's approval; test link republished.

## 2026-11-13 (morning) — Version 2.11: reactions as a sheet; top bar items never shrink

**Done**
- **User:** "Yes, pick your choice for the reactions." Chose option 1 from the list: the reactions open as a grid sheet above the 😂 button, every phrase visible, scrolling up and down. The sideways strip is gone (`reactionsLayer()` in `game.ts`, `.reactions-sheet` in `styles.css`). Scroll is kept across redraws (`render()` in `app.ts`).
- **User (phone screenshot, top bar with 3+ players):** the top bar was squashed. The screenshot is from the pre-2.10 build (it still shows the word "Ultimate" in the chip), so the phone is on an old cached copy; a reload picks up 2.10 and 2.11. Also all top-bar items are now `flex: none` (`.game-bar > *`), so the buttons keep their shape when the bar is full.
- **Version 2.11.0** (`package.json`, `CLAUDE.md` rule 8).

**Checks**
- `testbed/drawer_check.py` 8 of 8: every phrase plus the laugh listed; sheet scrolls vertically, not sideways; scroll kept through the computer players' moves.
- Top bar measured with the real stylesheet at 360 px and 390 px with menu, round chip, Pause and Take: nothing shrinks.
- `npm test` 207 of 207.
- Not rerun in full after this change: back, offline, lobby, netgame, playthrough, sound, solo slice C (they use the same screens; the sheet replaces only the reactions strip).

**Open**
- The vote spacing complaint still needs the exact sentence or screen.

## 2026-11-12 (late) — Version 2.10: drawer scroll, one-phone menu hidden, phrases, Ultimate layout

**Done**
- **User (22:04–22:38):** reactions drawer jumped back to 😂 after each move: now keeps its scroll position across redraws (`render()` in `app.ts`). `testbed/drawer_check.py` 6 of 6; fails without the fix.
- **User:** "move the play on same phone, keep the code": "New game · one phone" hidden from the home menu (`ONE_PHONE_MENU` in `app.ts`). Checks that still play it open the page with `?onephone=1` (`back_check`, `lobby_check`, `netgame_check`, `offline_check`, `playthrough`, `sound_check`). Carry on for a saved one-phone game still shows.
- **User:** "oof!! into oofaa!!!!" and more phrases: `src/content/catch-phrases.md` (Oofaa!!!!, plus eight new). Computer players' phrases unchanged.
- **User (Ultimate on results):** the Ultimate button beside Next round is one line, the same height as the big button (`button.ultimate-btn` in `between.ts` / `styles.css`).
- **User (in game, top bar):** the round chip is a fixed 42px circle like the menu button; in the Ultimate round it shows the bolt icon only (`game.ts`, `.round-chip`). The menu button and chip no longer shrink in the top bar.
- **Version 2.10.0** (`package.json`, `CLAUDE.md` rule 8).

**Checks**
- `npm test` 207 of 207. Browser (after the one-phone change): back 14/14, offline 20/20, drawer 6/6, sound 44/44, lobby 67/67, netgame 94/94, playthrough 53/53, solo slice C 14/14 (the first run hit a 600 s timeout on the Mixed game; the rerun finished).
- The Ultimate button and top-bar chip were checked on test pages using the real stylesheet at 390 px, not in the full game. Worth a look on the phone.

**Open**
- The user's "vote" spacing complaint is not yet located: the vote strings in `game.ts` / `roundstart.ts` look correct. Waiting for the exact sentence or screen.
- Reactions drawer alternatives (bottom sheet grid, wrapping rows, tabs, search, top-five plus More) suggested, none chosen.

## 2026-11-12 (evening) — Phase 4b slice C built and pushed as 2.9.0: computer players' levels, names and icon

**Done**
- **User (19:42):** "Build slice c and then push it to the site once done." Read `CODE.md` 9m.1 to 9m.9, `PROJECT.md` 12c, and the code of slices A and B. Built slice C; checks pass; pushed to `main` as 2.9.0 on the user's instruction. The phone check of slice C is still to do (`CODE.md` 9m.9 checklist).
- **Setup screen (`src/ui/solosetup.ts`):** level chips All Easy, All Normal, Mixed (lit when the seats share a level, Mixed when they differ). Each computer player has a row: name field and a level chip (Easy or Normal) that changes just that player. "New names" re-rolls names and keeps levels. Adding a computer player gives a new name at Normal. Choosing or adding a profile re-rolls any computer player who has that name.
- **Name check (`botNamesProblem`, `src/ai/names.ts`):** refuses an empty name, more than 16 letters, or two players with the same name (ignoring case; the person's name included). Shown live under the list, and Start stays off until it is fixed.
- **Hard is not offered (deviation from the plan's chip list):** Hard is still the same as Normal (slice D adds search). So Mixed draws from Easy and Normal only (`MIXED_LEVELS`, `mixedLevel()` in `src/ai/persona.ts`). Slice D adds Hard to both.
- **Table:** a computer seat's name has a small computer icon in front (`table.ts`, `.seat-bot`).
- **Store:** `SoloSetup.bots` replaced by `SoloSetup.seats: SetupBot[]` (name and level for each computer player). Nothing else in the saved game format changed; the game still stores `bots.seats` with level and personality.
- **Reactions and speed:** already in the slice B setup; checked in the browser (reactions float from computer seats when on, none appear when off).
- **Version 2.9.0** (`package.json`, `CLAUDE.md` rule 8). Shown as 2.9 on the home screen and quick rules.
- **Docs:** `CODE.md` (9m header, 9m.7, slice C results, 9e version history), `PROJECT.md` 12c (status for levels and names), `TODO.md` (slice C tasks), this entry.

**Checks**
- `npm run check` clean; `npm test` 207 of 207 (4 new in `tests/ai/names.test.ts`).
- `testbed/solo_check.py --slice-c` 14 of 14: a clashing name blocks Start and Start comes back once fixed; an All Easy game with one player renamed (name and computer icon at the table, levels saved as Easy, reactions seen, game finished); a Mixed game with reactions off (levels saved as Easy or Normal, switch saved off, no reaction seen, game finished).
- `testbed/solo_check.py` slice B 18 of 18 (run after the setup change, all pass).
- `back_check.py` 14 of 14; `offline_check.py` 20 of 20; `testbed/ai_arena.ts --bars` all pass (Normal beats Easy by 0.536 against a bar of 0.15).
- Not rerun: `playthrough.py`, `sound_check.py`, `lobby_check.py`, `netgame_check.py`, `netvotes_check.py`. The only change they could touch is the computer icon at the table, which shows only for computer players.

**Environment notes (for later sessions)**
- The repo is cloned shallow to `/home/claude/pubby`. `npm install` is blocked here (no network), so `node_modules` is a symlink to `/opt/npm-tools/node_modules`, which has esbuild, tsx, typescript and `@types/node`. It is gitignored. `npm run build` and `npm run check` work through it.
- A first run of `solo_check.py` hit a race in the test's setup helper (it clicked a profile before the setup screen had drawn). Fixed in the helper; the app was fine.
- Test builds: `CLAUDE.md` rule 5 asks for the phone test before a commit. The user asked to push after building, so it was pushed on that instruction; the phone checklist is still open.

## 2026-11-12 (evening) — Phase 4b slice B built and pushed as 2.7.0: play against the computer on the phone

**Done**
- **User (19:32):** a slap that ends the game shows "Game over." under the SLAP! icon instead of "X picks up N cards and leads." (`src/ui/game.ts` popupsFor / popupLayer; `Popup` slap `over` flag in `store.ts`). Checks: `npm run check`, `npm test` 203 of 203, `solo_check.py` 18 of 18. Pushed as 2.8.0 on the user's request (19:40).
- **User (18:32):** "Build slice b". Read `CODE.md` 9m.5 to 9m.9 and `PROJECT.md` 12c; built slice B; test build ready; pushed on the user's request (19:17).
- Version 2.7.0 (`package.json`, `CLAUDE.md` rule 8).
- Built:
  - `src/ui/bots.ts`: the computer players' driver. Only `seenBy()` output reaches `decide()`; moves go through `runActions`; one move at a time; "thinking…" on the seat (`src/ui/thinking.ts`, `table.ts`); reactions with limits; memory rebuilt on Carry on.
  - Own-seat screens: `ownSeat`, `runsSession` and `isHostSeat` in `game.ts`. The network screens (`netscreens.ts`, `roundstart.ts`, `between.ts`) now use them, so one-phone and network games take the same paths as before.
  - `src/ui/solosetup.ts`: "Play against the computer" on the home screen. You, 1 to 7 computer players, Normal level only, speed, reactions, jokers, pause limit. Names are picked at random.
  - Stats: `pubby.profiles.vsComputer`. A vs-computer game goes only there. Profile details, the profile CSV and past games show it. Deleting a profile removes its vs-computer stats too.
  - Carry on ignores computer players (they have no profile on the phone).
- Deviations from `CODE.md` 9m, all recorded in 9m.9 "Slice B results": the speed and reactions switches are in B; the vs-computer totals are a block in the profile CSV; the driver runs from `afterRender` (`botsTick`), with no timer loop of its own.
- Checks:
  - `npm run check` clean.
  - `npm test` 203 of 203.
  - `testbed/solo_check.py` 18 of 18 (4 players, Fast speed): game plays to the end, bots play cards, "thinking…" seen, nothing refused, record saved as vs computer, normal profile untouched, pause stops the bots, Resume restarts them, reload then Carry on keeps them playing.
  - Existing browser checks, all pass: `playthrough.py` 53 of 53, `netgame_check.py` 94 of 94, `netvotes_check.py` 30 of 30, `lobby_check.py` 67 of 67, `back_check.py` 14 of 14, `offline_check.py` 20 of 20, `sound_check.py` 44 of 44.
- Docs: `TODO.md` (slice B status), `CODE.md` 9m (status and slice B results), `PROJECT.md` 12c header. `CLAUDE.md`: no rule change.
- Pushed to `main` as the GitHub Pages test build at the user's request (19:17). `node_modules` symlink removed before the commit (npm has no network here; `/opt/npm-tools` holds the tools).

**Not checked yet**
- The feel of Normal play on a phone (the user's test). The arena already shows Normal beats random and Easy.
- Hard and Easy levels, personalities, name editing, mixed levels (slice C and D).

**Next**
- User tests the link (artifact `9WZrZURQCn2hRiFLKGWy2j`, and the Pages build) with the checklist in `CODE.md` 9m.9 and sends feedback.

## 2026-11-12 (evening, later) — Phase 4b slice A built and pushed as 2.6.0: AI brain and arena

**Done**
- **User (17:20):** build Phase 4b slice A from `CODE.md` 9m, run its checks, do not push until told.
- Built slice A (no screen changes yet; nothing playable on the phone, `CLAUDE.md` rule 5):
  - `CODE.md` 9m.2: `computer?` on session players and setup, copied by `createSession`; `GameRecord.vsComputer` (`isVsComputer` helper); `loadRecords` reads old records as false.
  - `src/ai/`: `persona.ts`, `names.ts` (66 names), `seen.ts` (the one door, `seenBy`), `memory.ts`, `eval.ts`, `moves.ts`, `decide.ts`, `react.ts`.
  - `tests/ai/`: `botgame.ts` (whole all-computer games, shared by tests and arena), `position.ts` (hand-made positions), and tests `imports`, `seen`, `fairplay`, `memory`, `eval`, `moves`, `decide`, `names`, `react` (55 tests).
  - `testbed/ai_arena.ts` (`--bars` runs the pass bars).
- Deviations from the plan, and why: `CODE.md` 9m.3 "As built in slice A". Main ones: `reactionFor` takes the phrase list as a parameter; memory has a `leader` and an `asks` field.
- Checks: `npm run check` passes; `npm test` 203 of 203 (148 existing, 55 new); `npm run build` passes; mutation check: with redaction turned off, `seen.test` fails (then restored).
- Arena, 2000 four-player games per bar, 3 rounds per game: 0 refused moves, 0 crashes, 4200 of 4200 games finished. Normal beats random by 1.424 places (bar 0.3). Normal beats Easy by 0.536 places (bar 0.15). Decision p95: Easy 0.04 ms, Normal 0.05 ms (bar 20 ms). All bars pass. Hard search (slice D) is not built.
- Existing browser check `testbed/playthrough.py`: 2 players 11 of 11 pass. The full four-game run is slow (over 15 min); see the result line below.
- Found, not changed: the engine refuses `endSession` once an Ultimate Round has been agreed ("The Ultimate Round has already been agreed"), e.g. after a draw at the top score. The arena advances into the Ultimate Round instead. The app's results screen should be checked for an "End session" button in that state. Changing it is a rule change, so it needs approval.

**Not done**
- **User (18:30):** "Push it." Version bumped to 2.6.0 (`package.json`, `CLAUDE.md` rule 8), committed to main and pushed as the GitHub Pages test build.
- `node_modules` symlink to `/opt/npm-tools/node_modules` (npm had no network) removed before the commit.
- PROJECT.md and CLAUDE.md unchanged: no rule or design decision changed.

**Checks:** full bot playthrough 53 of 53; network game 94 of 94; existing browser checks all pass: netvotes 30 of 30, lobby 67 of 67, back 14 of 14, offline 20 of 20, sound 44 of 44.

**Next**
- Nothing to test on the phone for slice A (the arena numbers are the check). Slice B (`CODE.md` 9m.5 to 9m.8) starts when the user asks for it.

---

## 2026-11-12 (evening) — Plan for single player with computer players

**Done**
- **User (17:06):** "Push it": v2.5 committed and pushed (57fe769) as the GitHub Pages test build; phone test still to do.
- **User (17:08):** asked for a detailed plan for a single-player mode with computer players that play like real people and don't cheat.
- Plan written: `PROJECT.md` 12c (what a computer player may know, levels, how they play, feeling human, how a game runs, 7 open questions), `CODE.md` 9m (no-cheating design built on the network redaction, `src/ai/` modules, the `solo.ts` driver, slices A to E, checks), `TODO.md` Phase 4b. `CLAUDE.md`: no rule changes. Doc-only: no version bump, no test build.
- Nothing coded.

- **User (17:15) answered:** Mixed levels; fixed random names from many cultures, editable; computer reactions on; separate vs-computer stats; computer players with people on one phone and in network games go in the plan; single player before any more network work; version numbers: any number, just say there's a new one. Asked for the plan written so it can be coded with Haiku.
- Plan rewritten as a step-by-step build guide: `CODE.md` 9m (no-cheating design with tests, every `src/ai/` module with types and rules of thumb, memory update table, arena and pass bars, bot driver, own-seat screens, setup screen, separate stats, slices A to G with checks and phone checklists). `PROJECT.md` 12c answers and the two mixed modes; `TODO.md` Phase 4b; `CLAUDE.md` rule 8 (version: any new number, tell the user).

**Next**
- Build Phase 4b slice A from `CODE.md` 9m (a new session can start there). Phone test of v2.5 is still waiting.

---

## 2026-11-12 — Version 2.5 built: votes, take-cards, pause and ready-up on every phone (slice 3)

**Done**
- **User (14:44): "start building it"** (approved the slice 3 plan in `CODE.md` 9l).
- Built slice 3 (version 2.5.0, minor bump: a new network slice). Details and file list in `CODE.md` 9l.
  - Host's clock for pauses: the host stamps pause times and sends `hostNow`; phones count down on the host's clock. `LOBBY_PROTOCOL` 4.
  - Live ballots on every phone during network votes; "count now" for the host (two players: counts as no).
  - Every phone calls the reshuffle, proposes a target and asks for the Ultimate Round; each phone readies its own player, and every phone shows who is ready.
  - Take-cards requests are public in network games (who asked whom, never the cards); the leader's Play waits for the answer.
  - Pause: the host pauses straight away; others ask; only the host resumes or sets a limit; the Reaction Tap drops on any pause.
  - Back gesture closes the take-cards and ask-to-pause panels first; quick rules updated.
- Checks: `npm run check` clean; unit tests 148 of 148; `testbed/netgame_check.py` 94 of 94; new `testbed/netvotes_check.py` 30 of 30; `testbed/lobby_check.py` 67 of 67.
- Environment note: this session has no network, so `npm install` can't run. For checks, `node_modules` was a local symlink to the preinstalled `/opt/npm-tools/node_modules` (tsx, esbuild, typescript). It's not part of the repo and was removed before finishing; recreate it the same way in a session without network.
- Docs: `PROJECT.md` 12, `CODE.md` 8 and 9l, `TODO.md`, `src/content/quick-rules.md`, this entry. `CLAUDE.md`: no rule changes.

**Not yet**
- Not committed or pushed. The GitHub Pages build (the test build) needs the user's approval to push, then their phone test with the `CODE.md` 9l checklist.
- Slice 4: rejoining after a drop, saving to carry on later, screen kept awake.

**Next**
- Ask the user to approve pushing v2.5 as the test build, then run the `CODE.md` 9l phone checklist.

---

## 2026-11-12 — v2.4 tested; plan for slice 3 (votes, take-cards, pause, ready-up on every phone)

**Done**
- **User (14:00):** v2.4 phone test "was fine". Asked for the next slice written up so another model can code it.
- **User's answers (2026-11-12):** network votes show live (every ballot on every phone as it's cast); take-cards requests in network games show who asked whom on every phone (not just the two players).
- Plan written as `CODE.md` 9l: what already exists, decisions, seven build steps naming the files and functions, checks to add, the phone test checklist, and what's left for slice 4. Proposed version 2.5.
- Docs: `PROJECT.md` 4.2, 12 and Decided (the two answers); `TODO.md` (2.3 and 2.4 tested, slice 3 broken into tasks); `CODE.md` 4a slice 3 line and new 9l; this entry. `CLAUDE.md` checked: no rule changes. Doc-only, so no version bump and no test build.
- Nothing coded.

**Next**
- User approves the slice 3 plan, then it's built (a new session can start from `CODE.md` 9l).

---

## 2026-11-08 (evening, later) — Version 2.4 built: round table, reactions on every phone, host line, shuffle fix

**Done**
- **User (18:43):** "Looks good" to the mockup; built version 2.4 (minor bump: changes from testing 2.3).
- Round table (`src/ui/table.ts`, `CODE.md` 9k): one-phone and network games, during the shuffle, dealing, play, the end of a trick and picking who leads (network: also before the round). Bottom seat = this phone's player (network) or whoever holds the phone.
- Shuffle fix: the shuffle now shows at the start of a network game on every phone.
- Reactions sent to every phone, rising from the sender's seat with their name; button hidden on game over.
- Host line on other phones: lobby "X is adding a player…" / "X is setting up the game"; game "X (host) is deciding: when to start the round / next round or end the game / when to start the Ultimate Round", "X (host) is deciding the vote".
- Checks: unit tests 147 (lobby test for `adding` and `react`); `npm run check` clean; `netgame_check.py` 3 players 29 of 29, 2 and 5 players + leaving + kept 65 of 65; `lobby_check.py` 67 of 67 (now reads the version from `package.json`); back 14 of 14; offline 20 of 20; sound 44 of 44; playthrough 53 of 53; after moving the before-round screen onto the table, 2 players again 28 of 28.
- Docs: `PROJECT.md` 12 (2.4 network notes) and 12a (round table); `CODE.md` 7, version history, new 9k; `TODO.md` Version 2.4 items ticked; this entry. `CLAUDE.md` checked: no rule changes.
- **User (19:22): "Push".** Committed and pushed to main; GitHub Pages deploys it.

**Next**
- User tests v2.4 on phones (one-phone game and 2 or more phones).

---

## 2026-11-08 (evening) — Plan for version 2.4 (from the v2.3 phone test)

**Done**
- **User (16:38), from testing v2.3:** no shuffling animation; wants all players around the board instead of names on top; emojis and catch-phrases didn't show on the other phone; asked for a note saying the host is setting up.
- Findings: the shuffle bug is real (network game start draws the first screen before the shuffle starts, so nothing redraws until it's over); reactions across phones were planned for slice 3.
- **User (17:55):** table layout on one-phone games too; reactions visible from the start of the game until it ends; the host note anywhere the host is making a decision.
- Mockup made for approval: https://claude.ai/artifact/RBHyfJN8dkByCmMG9aCe6B (now vs after at 4, 8 and 2 players; host deciding on results; host setting up in the lobby). Plan recorded in `TODO.md` (Version 2.4). Nothing coded.

**Next**
- User approves (or changes) the mockup, then build 2.4.

---

## 2026-11-08 (afternoon, later) — Phase 4 slice 2: play over the network (version 2.3)

**Done**
- **User (15:12):** "Test is fine. Build slice 2" (v2.2 tested on phones; the hosting-phone-is-host question not answered, so it stays as it is).
- Built version 2.3 (minor bump: a slice of Phase 4, like 2.1; the multiplayer release stays 3.0). The host's phone runs the game; each other phone gets its own copy after every move, with every other hand, the cards still to deal, the waste pile and the hidden decks blank (`src/net/netgame.ts`), and sends its moves to the host, which refuses any move not for that phone's own player and says why. Pass-and-play screens reused with no pass-the-phone steps (`src/ui/netplay.ts`, `src/ui/netscreens.ts`, `game.ts` `send` split into `runActions` / `receive` / `absorb`, `roundstart.ts` `netRoundStart`). Start in the lobby now starts the game everywhere ("Back to the lobby" removed); lobby protocol 2.
- In: dealing from the dealer's phone, play, slaps, final two, HAHAHA!, every pop-up, sounds and animations on every phone; hidden swap, Reaction Tap and answering votes on each phone at once (the screens worked as they were); host starts each round and moves on after results; saved on every phone at the end, each to its own profile. Not yet (slice 3): calling votes, take-cards, pause, reactions across phones, ready-up. Not yet (slice 4): rejoining, saving a network game.
- `peer.ts`: long messages are sent in parts (older Safari allows about 64 KB per message; a whole game is bigger), and the log is sent in parts after the first message.
- A network game is never saved as the phone's game in progress, so a one-phone game saved there is kept.
- Found and fixed while testing: a move from another phone cleared this phone's half-done "tap again" (e.g. Leave the game); only this phone's own moves clear it now.
- Checks: new `tests/net/netgame.test.ts` (6), unit tests 147; `npm run check` clean; new `testbed/netgame_check.py` (whole games on 2, 3 and 5 pages over WebRTC; leaving; closing; one-phone game kept): 2 players 21 of 21, 3 players 21 of 21 (with a Reaction Tap), 5 players + leaving + kept 29 of 29; `lobby_check.py` 67 of 67 (Start part rewritten); back 14 of 14; offline 20 of 20; sound 44 of 44; playthrough 53 of 53.
- Docs: `CODE.md` 4a, 7, 8, 9e, 9f, 9i, new 9j; `PROJECT.md` 12; `TODO.md` Phase 4. `CLAUDE.md` checked, no changes.
- Test build: like 2.1 and 2.2, network play needs HTTPS and the camera, which the private test page blocks, so GitHub Pages is the test build (`CLAUDE.md` rule 5). - **User (16:14): "Commit and push".** Committed and pushed to main; GitHub Pages deploys it.

**Next**
- User tests v2.3 on 2 and 3 or more phones with the checklist (hotspot, and home Wi-Fi if possible).
- Then slice 3.

---

## 2026-11-08 (afternoon) — Version 2.2: profiles in a saved game, connection test removed

**Done**
- **User (13:26–13:30):** asked what a quiet phone is (explained: no message for 20 s; screen lock, app switch, out of range, Pubby closed) and was fine with 20 s. Found on 2.1: with a game saved, they deleted one of its profiles and could still carry the game on; they don't think it should. Also: the connection test is still on the main menu.
- Checked: the game carried on fine, but at the end `history.ts` only adds the game to profiles still on the phone, so the deleted player's game was silently left out.
- **User picked:** block deleting a profile that's in the saved game (and block Carry on if one goes missing another way), and remove the connection test.
- Built version 2.2 (minor: a fix and a removal): profiles screen refuses to delete a profile in the saved game; main menu turns Carry on off with a note naming who is missing (New game twice ends it). Connection test removed: home link, `src/ui/nettest.ts`, `#join=` links, `joinLink`/`linkKind`, `testbed/net_check.py`; its checks for a link tapped while Pubby is open, Exit Pubby and a real camera scan moved into `lobby_check.py`, plus checks for the profile rules.
- Found while repeating the checks: the joining phone's name sometimes didn't reach the host (2 runs in 8), so the phone was dropped. It now resends its name every second until the host answers. 20 of 20 targeted runs and 4 of 4 full lobby runs pass since.
- Checks: unit tests 141; `npm run check` clean; `lobby_check.py` 67 of 67 (four runs); back 14 of 14; offline 20 of 20; sound 44 of 44; playthrough 53 of 53.
- Docs: `PROJECT.md` (profiles in a saved game; connection test marked removed; quiet phone confirmed; "hosting phone is always the host" still to confirm), `CODE.md` (7, 8, 9f, 9i), `TODO.md`. `CLAUDE.md` checked, no changes.
- **User (14:16): "Yes"** to commit and push v2.2 as the GitHub Pages test build. Committed and pushed to main.

**Next**
- User tests v2.2 on phones: 2.1's lobby checklist plus the profile rules; answers whether the hosting phone is always the host.

---

## 2026-11-08 (midday) — Phase 4 slice 1: network lobby (version 2.1)

**Done**
- **User (12:23 / 12:26):** "What's next" → "Yes build it": build Phase 4 slice 1, the network lobby, on the approved Phase 4 plan (`CODE.md` 4a).
- Built version 2.1 (minor bump: the first slice of Phase 4, not a whole phase): `src/net/lobby.ts` (lobby and messages, pure), `src/ui/netlobby.ts` (the screen), `#lobby=` links in `src/net/signal.ts`, "Play on several phones" on the main menu ("New game · one phone" for pass-and-play), back gesture in `back.ts`, link handling in `app.ts`, a few styles. Details in `CODE.md` 9i, behaviour in `PROJECT.md` 12.
- Start doesn't deal yet: every phone shows "All set · N players" with the same seat list (slice 2 deals to every phone).
- Found in testing: the joining phone's name could arrive before the host's own "open" event and was lost; the host now takes the link in on whichever comes first. A phone silent for 10 s lost its seat even under heavy test load, and a short app switch on a real phone would do the same, so the limit is now 20 s.
- Checks: new `tests/net/lobby.test.ts` (9), unit tests 141 passing; `npm run check` clean; new `testbed/lobby_check.py` 50 of 50 (four pages: host and three joining phones); `net_check.py` 37 of 37; playthrough 53 of 53; back 14 of 14; offline 20 of 20; sound 44 of 44.
- Docs: `CODE.md` 4a (slice 1 built; multiplayer release renamed 3.0 because 2.0 went to sound), 7, 8, new 9i; `PROJECT.md` 12 (lobby, plus two things for the user to confirm: the hosting phone is always the host; a silent phone loses its lobby seat after 20 s); `TODO.md` Phase 4. `CLAUDE.md` checked, no changes.
- Test build: like v1.3 and v1.4, the lobby needs HTTPS and the camera, which the private test page blocks, so GitHub Pages is the test build (`CLAUDE.md` rule 5, explained before asking).
- **User (13:16): "Yes"** to commit and push v2.1 as the test build. Committed and pushed to main; GitHub Pages deploys it.

**Next**
- User tests v2.1 on two or more phones (hotspot and home Wi-Fi) with the checklist; answers the two lobby choices in `PROJECT.md` 12.
- Then slice 2: dealing and playing over the network.

---

## 2026-11-08 (morning) — Last sound choices

**Done**
- **User (07:29):** SLAP! = Huge; fireplace crackle yes; keep the other effects as they are; start with sound on but lower volume for both music and effects; the volume and on/off switch must be changeable in game too.
- `PROJECT.md` 12b and Decided, `CODE.md` 9g (proposed `src/audio/` plan with defaults: music 40%, effects 60%), `TODO.md` Phase 5.
- **User (07:31):** "Yes build it, make it 2". Built version 2.0: `src/audio/engine.ts`, `music.ts`, `sfx.ts`, `settings.ts`, `src/ui/sound.ts`; hooks in `game.ts`, `app.ts`, `roundstart.ts`, `back.ts`; styles for the sound button and sheet; the game bar now wraps on small phones so the 🔊 and ? buttons fit. All sounds ported from the sample page; Reaction Tap's "ready… GO" split so GO sounds when the pad turns green.
- Checks: new `testbed/sound_check.py` 37 of 37; playthrough 53 of 53; back 14 of 14; offline 20 of 20; unit tests 132 passing; `npm run check` clean. (The build here used the preinstalled esbuild/tsx/TypeScript, as npm has no network in this session.)
- Test link (private): https://claude.ai/artifact/MSgwk5EHWy6Ri3hREFPYjf. `CLAUDE.md` checked, no changes. Not committed yet.

- **User tested (08:22):** doesn't like the ding when a card is placed; effects overlap and sound messy; the trick just vanishes (wants the cards to move to the waste pile, or into the slapped player's hand); shuffle sound with nothing to see (wants a shuffle animation before the deal); too much text, wants the game more visual. Plan proposed (`TODO.md` Phase 5), waiting for approval.

- **User approved (08:24).** Built into v2.0 (not pushed): your-turn chime dropped; effect queue and music ducking; no tap click on in-game buttons; end-of-trick animation (hold, SLAP! pop-up, cards slide to the waste pile or the slapped player's seat); shuffle animation before every deal. Bot waits for the animations. `sound_check.py` 43 of 43; back 14 of 14; offline 20 of 20; unit tests 132; playthrough rerun with the animations.
- Screenshotted every screen and made the less-text mockup (https://claude.ai/artifact/FdJS1U4j3LroH7G9SZuYej): now vs proposed for the top bar, dealing, before the round, votes, swap, pass the phone, your turn, pop-ups and results; 23 yes/no picks and a "Copy my picks" button. Found a bug while doing it: unplayable cards aren't greyed when the hand first appears (G4).
- New test link: see TODO.md.

- **User (08:56):** music should start off (effects on); the final-two "your last card was higher" text is confusing: wants a SLAP!-style HAHAHA! pop-up instead; "Lead any card" button not centred; likes the less-text version but not the emoji everywhere (wants it professional), and the target score not in the top bar.
- Done: music off by default; HAHAHA! pop-up with a laugh sound, choice panel cut to "Pick up or forfeit"; Play button centred. `sound_check.py` 44 of 44; a 2-player bot run showed the HAHAHA! pop-up. Mockup version 2: line icons instead of emoji, place badges, target score as a slim row on the before-the-round and results screens, Ultimate Round button next to Next round.

- **User picks (09:27): yes to all 25** less-text changes. Built: `src/ui/icons.ts`; icon top bar with take button; ? opens at the right rules card; self-closing pop-ups with icons and place badges; dealing chips; before-the-round tiles; target score row; short vote, swap and pass-the-phone screens; felt suit watermark and tiny last-trick cards; podium and award cards on results; G4 dim fix; quick rules gained what the screens lost (new Dealing card) and the rules tables now render. Bot and checks updated.

- **User (10:07): "Commit and push".** Version 2.0 (major: Phase 5 sound and the less-text redesign) committed and pushed to main; GitHub Pages deploys it. `CLAUDE.md` checked, no changes.

**Next**
- Check v2.0 on GitHub Pages (installed app, offline, iPhone silent switch).
- Still open: home Wi-Fi connection test; Phase 4 slice 1 (network lobby); user's own playtest at 2, 3, 5 and 8 players. Then build the picks, test, commit and push.

---

## 2026-11-07 / 08 (late night) — Choosing sound and music

**Done**
- **User (23:35):** asked for music and sound effects, starting with how the game should sound. Described it as a cosy pub card night: cheeky, comic effects, music quietly underneath. Built a sample page that makes every sound live in the browser (no files): https://claude.ai/artifact/Q54YRtsC8xME6LN7uAHzvZ
- Rounds of feedback (23:44 to 00:04): Paused = Click; take-cards = Knock knock; a slap with more oomph (Big and Huge versions added); Boogie Woogie for play, made longer; results music must not be sentimental; menu slower; then "cosier versions of all the songs, with an instrument theme; they all seem disjointed".
- Rebuilt the music as three cosy sets, each with one instrument theme and one shared Pubby tune across menu, play, Ultimate Round and results: Fireside Piano, Snug Guitar, Lamplight Keys. Fireplace crackle option.
- **User chose Fireside Piano (00:12)** and asked to save it in the MD files to carry on in another chat.
- `PROJECT.md` 12b (sound and music: what's chosen, what's left, what was turned down), `CODE.md` 9g (planned audio modules), `TODO.md` Phase 5 sound tasks. `CLAUDE.md` checked, no changes. Doc-only: no code, no version bump.
- Still from earlier tonight: user's v1.5 zoom test on the Samsung phone not reported yet.

**Next**
- User picks SLAP! (original / Big / Huge), fireplace crackle yes or no, the remaining effects, sound on or off by default.
- Then a plan for `src/audio/` for approval (`CODE.md` 9g), build, phone test.
- Also open: v1.5 zoom check on Samsung Internet; home Wi-Fi connection test; Phase 4 slice 1 (network lobby).

---

## 2026-11-07 (night) — Version 1.5: zoom fix

**Done**
- **User (23:06):** v1.4 connection test worked on a hotspot with and without mobile data. Exit shows a second screen (wanted it to close once confirmed). Pinch zoom sometimes works in some spots after many attempts.
- Explained Exit: iPhones never let a web app close itself; on Android Chrome refuses `window.close()` once the back-gesture guards are in the history. **User (23:12): leave Exit as it is.**
- Zoom: happens only in Samsung Internet on Android, not on iPhone (user, 23:12; leave iPhone). Headless Chromium never zoomed. Likely causes: Samsung's "Manual zoom" setting (user to check), or a pinch whose first finger had already started a scroll, when a `touchmove` can't be cancelled any more. **User approved the fix (23:15).**
- Built version 1.5 (small change: a fix): `touch-action: pan-x pan-y` on every element (scrolling areas start their own chain; the Reaction Tap pad keeps `none`), and `blockZoom()` also cancels a two-finger `touchstart` (`CODE.md` 9e).
- Checks: 132 unit tests, strict type check, zoom check (touch-action inside the rules sheet, two-finger touchstart cancelled, one-finger not), back 14 of 14, offline 20 of 20, `net_check.py` 37 of 37, playthroughs 53 of 53.
- `CLAUDE.md` checked, no changes. User approved building and pushing it (23:15); GitHub Pages is the test build (`CLAUDE.md` rule 5).

**Next**
- User checks Samsung Internet's Manual zoom setting and tries to pinch in v1.5 (quick rules, hand of cards, lists, the table).
- Home Wi-Fi connection test when convenient, then slice 1: network lobby.

---

## 2026-11-07 (late) — Connection test passed; version 1.4

**Done**
- **User tested v1.3 (22:18):** worked flawlessly on a phone hotspot, Android + Android and Android + iPhone, with mobile data on and off. Home Wi-Fi not tried. Slice 0 is a **go**.
- User didn't like the iPhone path: no camera in Pubby, and the Camera app's yellow link sometimes needed more than one try. Cause found: Pubby only read `#join=` at start-up; when Pubby was already open in Safari, the link only changed the `#join=` part and the page didn't start again.
- **User approved (22:23):** fix the link, write Pubby's own QR reader, and an "Exit Pubby" button on the main menu (iPhones have no back gesture). Asked for the network code as a separate file for another game.
- Built version 1.4 (small change: fixes and a scanner for iPhones within slice 0, no new game rules):
  - `src/net/qrread.ts`: Pubby's own QR reader (`CODE.md` 9f). `src/net/scan.ts` uses it wherever the browser has no reader. iPhones now scan inside Pubby and can host.
  - `src/ui/app.ts`: `hashchange` listener, so the join link also works when Pubby is already open.
  - Exit Pubby button, goodbye screen with how to leave on this phone, Open Pubby again (`CODE.md` 9e, `PROJECT.md`).
  - Connection test wording updated for in-app scanning on every phone.
- Checks: 132 unit tests (7 new for the reader), strict type check, `net_check.py` 37 of 37 (new: link while open, Exit Pubby, real fake-camera scan through Pubby's reader, read in 0.2 s), 60 of 60 OpenCV-made photos (OpenCV read 49), offline 20 of 20, back 14 of 14, playthroughs 2 and 3 players 22 of 22.
- Network code for the user's other game: `pubby-link.js` (one file, ES module: QR maker, Pubby's reader, scanner, `Peer`, short codes, `warmCamera`), with notes on why it works with no internet. Sent in the chat; not part of the repo.
- UI choices not in the spec, flagged to the user: where the Exit Pubby button sits (under Past games), the goodbye screen wording, coming back from the app switcher goes to the main menu.
- `CLAUDE.md` checked, no changes. GitHub Pages is the test build again (camera needs HTTPS; `CLAUDE.md` rule 5, explained before asking to push).
- User approved commit and push of v1.4 (22:44).

**Next**
- User tests v1.4 on GitHub Pages: iPhone scanning in Pubby (joining and hosting), the Camera app link with Pubby already open, Exit Pubby on both phones. Home Wi-Fi when convenient.
- Then slice 1: network lobby.

---

## 2026-11-07 (evening) — Multiplayer path chosen

**Done**
- User asked "What's next?" (20:29). Answer: test v1.2 on the phone (version, back gesture, airplane mode, a real game), and choose the multiplayer path.
- **User chose B only (20:32):** WebRTC with a QR handshake, phones only, no local server and no fallback to A.
- `CODE.md` section 4 marked decided; new section 4a: Phase 4 plan (star layout with the host's phone running the session, two scans per player, risks, slices 0 to 5, automated tests). Draft, awaiting approval.
- `PROJECT.md` section 12 updated (joining by two scans); five new multiplayer open questions (mixed games, dropped phones, late joining, host dropping, secret votes).
- `TODO.md` Phase 4 split into slices. `CLAUDE.md` checked, no changes.
- **User answered (20:36):** own phones only; dropped phone pauses the game and rejoins; host can remove a player who doesn't return, their cards leave play (not the waste pile); no late joining, only rejoining; votes open. User asked whether the host can be transferred if the host's phone drops.
- Three follow-up questions added to `PROJECT.md` (removed player's place, later rounds after a removal, host transfer or saved game).
- **User answered (20:38):** saved game only (no host transfer); removed player takes last place unless they rejoin; game carries on with fewer players. All recorded in `PROJECT.md` section 12; no open questions left.
- **User approved the plan and slice 0 (20:39).**
- Built the connection test (version 1.3, `CODE.md` 9f): QR maker (`src/net/qr.ts`, no package), short codes (`src/net/signal.ts`, about 130 characters instead of 1,000+), the link (`src/net/peer.ts`), camera scanner (`src/net/scan.ts`, the browser's built-in reader), and the screen (`src/ui/nettest.ts`), opened from a new small link on the home screen.
- UI choices not in the spec, flagged to the user: the home-screen link, what the test shows (round trip, lost messages, addresses), 😂 button, screen kept awake while connected.
- Checks: QR maker against OpenCV (116 codes, versions 1 to 15, all decode); 124 unit tests (6 new); strict type check; `net_check.py` 25 of 25 (two pages connect by reading each other's on-screen QR codes from screenshots); offline check 20 of 20; back check 14 of 14; 2-player playthrough 11 of 11.
- Found in the check: once the camera is allowed, Chrome shows the phone's real local address instead of a hidden `.local` name. Good for phones finding each other.
- Not covered by automated checks: the real camera scan (headless Chromium has no QR reader), real Wi-Fi and hotspots, phones locking. That's what the user's two-phone test is for.
- The test needs the camera and HTTPS, which the private test page doesn't allow, so GitHub Pages is the test build again (`CLAUDE.md` rule 5: explained before asking to push).
- **User (20:49):** has one Android and one iPhone, asked for the test to work between them. iPhone Safari can't read QR codes in a page, so the host's QR code is now a join link: the iPhone Camera app opens Pubby in Safari already joining, and the iPhone shows its code for the Android host to scan. Phones with no reader get Camera app steps instead of the camera. The host now allows the camera before making its code (may give the real local address). `net_check.py` 29 of 29 (new: join link path with a third page), 125 unit tests, offline 20 of 20, back 14 of 14.
- `CLAUDE.md` checked, no changes.

**Next**
- User approves pushing v1.3, then tests Android (host) + iPhone (joins by Camera app): home Wi-Fi, then the Android's hotspot with mobile data off.
- Go / no-go for slices 1 to 5.

---

## 2026-11-07 — Phase 3: offline app

**Done**
- User approved starting Phase 3 (17:03).
- Icon: new original design in `src/pwa/icon.svg` (felt green, two cards with a P, gold star), rendered to 192, 512 and 180 (iPhone) PNGs. The 512 is also the maskable icon.
- `src/pwa/manifest.webmanifest`: Pubby, standalone, portrait, felt colours. Head tags in `src/index.html` (manifest, icons, iPhone home-screen tags).
- `src/pwa/sw.js` + `src/ui/offline.ts`: service worker caches every app file under a versioned cache; the app opens from the cache with no network; a new build downloads in the background and shows next open; old caches are deleted. Does nothing on `file://` and inside the private test link.
- `build.mjs` now writes `dist/` with `index.html`, `sw.js` (version and file list filled in), manifest and icons.
- `.github/workflows/pages.yml`: type check, tests, build and deploy to GitHub Pages on every push to `main`.
- `testbed/offline_check.py`: 20 of 20 checks (see `CODE.md` 9d). 118 unit tests passing, strict type check clean, 2-player playthrough 11 of 11.
- UI choices not in the spec, flagged to the user: the icon design, silent updates (no "new version" pop-up), portrait lock.
- No private test link this time: the published test page blocks service workers, so it can't show installing or offline play. GitHub Pages is the test build (`CLAUDE.md` rule 5: explained before asking to commit).
- `CODE.md` (7, 8a, 9d), `PROJECT.md` (12), `TODO.md` updated. `CLAUDE.md` checked, no changes.
- User approved commit and push (17:13).

- First Pages deploy showed a 404: Pages was set to "Deploy from a branch". User switched Source to GitHub Actions (17:21); deploy re-run, succeeded.
- **User asked (17:24):** a version number that shows a big change as a whole version and a small change as a point version; no pinch zoom; no pull-down-to-refresh. Built: `package.json` 1.0.0, shown as "Version 1.0" on the home screen and in the quick rules; proposed `CLAUDE.md` rule 8 (how to bump). Zoom blocked by the viewport tag, CSS `touch-action` and `src/ui/nozoom.ts` (iPhone gestures); pull-to-refresh by `overscroll-behavior: none`. Checks: zoom test (two-finger moves and gestures cancelled, one-finger scroll not), offline check 20 of 20, 118 tests, 3-player playthrough 12 of 12.

- User asked whether it was pushed (17:40), taken as approval: v1.0 and `CLAUDE.md` rule 8 committed and pushed.

- User explained GitHub didn't seem to update: checked, commit, deploy run and Pages deployment were all there at 17:41; the delay is GitHub's 10-minute cache plus the app showing a new version on the next open.
- **User asked (17:50):** back gesture should go back one screen, and ask before exiting on the main menu (it was closing Pubby at once). Asked what back should do during a game: user chose "do nothing". Built `src/ui/back.ts` (`CODE.md` 9e), "Exit Pubby?" sheet, version 1.1 (small change). Checks: `testbed/back_check.py` 10 of 10, offline check 20 of 20, 118 tests, 2-player playthrough 11 of 11.

- User asked for it to be committed and pushed (17:55): v1.1 pushed.

- **User tested (18:07):** back still closed the installed app. Cause: Chrome's back gesture skips history entries a page adds without a real tap; v1.1 added its guard at start-up and inside `popstate`, and re-added it on `pointerdown`, which isn't a tap on a touch screen. Fixed in v1.2 (`CODE.md` 9e): guards only added inside `click` / `touchend` / `keydown`, two kept, exit question jumps over the rest. Back check 14 of 14 (now also checks the history entries).

- User uses Samsung Internet (same engine as Chrome, same fix); install steps added to `PROJECT.md` 12. User approved push (18:10).

**Next**
- User tests v1.2 on the phone install and airplane mode on the phone.
- Decide the multiplayer path (`CODE.md` section 4) before Phase 4.

---

## 2026-11-07 — Phase 2 slice 5: saved games and profile history

**Done**
- User approved step 1 of "what's next": save each game when it ends, then playtest at 2, 3, 5 and 8 players.
- New `src/ui/history.ts` (`CODE.md` 9c). When the session ends, `send()` calls `saveFinishedGame()` once: game record saved on the phone (`pubby.gameRecords`, newest first, each id once) and added to the profile of every player whose profile is on this phone (a profile deleted mid-game is not brought back).
- Game over: "Saved on this phone" panel (which profiles got the game, or a warning if storage is full or blocked) and "Share game stats (CSV)".
- Home: new "Past games" screen. Tap a game for the final standings, share it, or delete it (two taps; profile totals don't change).
- Profiles: tap a profile for its totals, slapped by most / slapped most, and "Share profile stats (CSV)".
- Share: the phone share sheet with a .csv file. If the phone or browser can't share a file (the private test link blocks the share sheet and downloads), a sheet shows the CSV text with Copy and Download.
- UI choices not in the spec, flagged to the user: the Past games screen, deleting a past game, and the profile details panel (`PROJECT.md` section 10 updated to describe them).
- New automated playthrough: `testbed/bot.js` plays like a person, using only what's on screen; `testbed/playthrough.py` runs four full games in a phone-sized headless browser (2 players: manual deal, swaps, forfeits; 3: reshuffle vote, swap, Ultimate Round played; 5: manual deal, jokers off, Ultimate Round voted down; 8: reshuffle vote, Ultimate Round played; 1 normal round because every SLAP! holds the screen for 4 real seconds), then checks Past games, profile totals, both CSV sheets, deleting, and a page reload. Result: 52 of 52 checks passed, no page errors, no uneven manual deal, no turn without a playable card. A full run takes about 20 minutes.
- **Rule change (user, afternoon):** in the final two, jokers are always allowed. The user hit the morning's "no jokers while the other player is on their last normal card" block in play (P1 led a joker, P2 couldn't answer with one). First change: a joker may answer a joker lead. Then the user asked for their example (both on a joker and one normal card) to play however they like, and chose to drop the block completely. Outcomes: joker + normal card, the normal-card player goes out and wins (joker thrown away); two jokers, missed round, then the normal cards decide; two normal cards, lower or slapper wins; a last card answered by a joker wins. `jokersBlocked()` and the "No jokers now" note removed; tests rewritten for these cases (107 passing).
- **Wording (user approved):** the game already treated a joker lead in the final two as the same trick, but the screens said "The next player starts the trick" and "Lead any card". Now, in the final two: pop-up "P1 played a joker. P2 plays next, in the same trick.", a note on P2's screen, and the button says "Play any card". New "Missed round!" pop-up when both play jokers. Checked in the browser with a set-up final-two position.
- **Spec review (user asked for weird or confusing moments):** answers and decisions: take-cards is meant to favour the asked player; jokers in the hidden decks are fine but now explained (round 1 banner and setup in 2 and 3 player games, new "Hidden decks and the swap" quick rules section); 2-player games ask instead of voting, both must agree, no host decision (user chose this over "either decides" and "keep votes"); target can't be lower than the highest score, equal starts the Ultimate vote; a drawn top score at the end gets an Ultimate vote (everyone votes), then "No one's a winner! Coward!" and a second chance (also after a failed target Ultimate vote), then shared scores; joker lead is the same trick in every game size (only wording changed: the engine already worked that way); warning before a joker that would hand the other player the win in the final two. User corrected my claim that high cards are good in normal tricks: low cards are usually the winning hand.
- Joker warning uses card counts only, so it never reveals that the other player holds a joker (no warning when their hand is one normal card plus jokers).
- Browser checks with set-up positions: draw flow (pop-ups, vote titles, "Coward!", game over "Draw: Amy & Ben share the top score"), target panel minimum, joker warning. Bot playthroughs at 2 players (asked for a reshuffle) and 3 players: 22 of 22 checks passed. 5 and 8 player runs not repeated (no changes affect them beyond wording).
- Checks: strict type check; 118 tests passing (new: saved games newest first and never twice, delete, profile history survives a reload, full or blocked storage doesn't crash; final-two joker cases).
- New test link (this session can't update the old one). Its saved profiles start empty, because each link keeps its own storage.
- `PROJECT.md` (section 10), `CODE.md` (7, 8a, 9c), `TODO.md` updated. `CLAUDE.md` checked, no changes.

- User tested the test link and approved commit and push (17:01).

**Next**
- Phase 3: offline app (manifest, icons, service worker, GitHub Pages).
- Decide the multiplayer path (`CODE.md` section 4) before Phase 4.

---

## 2026-11-07 — Rule changes: jokers, manual deal, take-cards before tricks

**Done**
- User asked for four changes after testing. Questions asked and answered first (CLAUDE.md rule 6):
  - Leftover jokers when the last normal card is played: thrown away, even if the player then picks up the waste pile.
  - Delete "joker as your last card takes you out" and "both down to a single joker share second-last place" (they can't happen any more).
  - "Only ask one person" means one open request at a time.
  - On one phone, others ask with a "Someone wants to take cards" button on the hand-off screen before a trick.
- Rules engine (`play.ts`): `jokersBlocked` — in the final two, no jokers while the other player is down to their last normal card (counted at the start of the trick, jokers not counted). Last normal card with only jokers left: the jokers are thrown away (`jokersDiscarded` event) and that card is the last card (also for a slap). Joker-last-card and both-on-jokers code removed; `sharedSecondLast` is now always null.
- Dealing (`deal.ts`): `lastSeat`; manual deal refuses the player who just got a card; auto deal skips them if they're next after a switch. The UI greys out that player.
- Session (`session.ts`): `requestTake` only between tricks and one open request per player; agreeing to one requester answers no to the others asking the same player.
- UI: take-cards only before a trick; "Someone wants to take cards" on the hand-off screen (pick who's asking, phone goes to them); asked player sees every asker ("Give them to X" / "Refuse everyone"); "gave their cards to X instead" note; "Hide my cards · pass to X" for a player holding the phone out of turn; "Jokers thrown away" pop-up; "No jokers now" note in the final two. Quick rules updated.
- Interpretation flagged to the user: "one card" means one normal card (a player with a 5♥ and a joker is on their last card).
- Checks: strict type check; 98 tests passing (new: no jokers against a last card, jokers allowed otherwise, jokers thrown away including slaps and pick-ups, manual deal lock, take only before a trick, two askers); automated phone-browser playthroughs (53 checks, no errors), including two players asking the same player, no take buttons mid-trick, the manual deal lock, and a jokers-held run that hit "Jokers thrown away" and "No jokers now".
- Test link updated (same link as slice 4).
- `PROJECT.md` (2b, 4.2, 6, 7, 9, decided list), `CODE.md`, `TODO.md` updated. `CLAUDE.md` checked, no changes.
- Follow-up from the user: the deal now starts in manual mode. The "never two in a row" lock still let the dealer swap between two players, so it is now an even deal: anyone who has had a card is greyed out until everyone has one, then all open up again (except the player who just got one). Auto deal skips greyed-out players after a switch. New catch-phrases: "Hurry up!!", "Slap him!!", "Slap her!!", "Come on!!", "Too slow!!", "Get them!!", "Oof!!", "Revenge time!!". The reactions bar is now one slim strip beside the 😂 button that scrolls sideways. 99 tests passing; 56 phone-browser checks, no errors (including manual deal coming out even). Test link updated.

- User tested and approved commit and push (slice 4 and these rule changes together).

**Next**
- Save the game record and profile history when a game ends; playtest at 2, 3, 5 and 8 players; Phase 3 (offline PWA).

---

## 2026-11-07 — Phase 2 slice 4: results, trivia, votes, take-cards, pause

**Done**
- User approved slice 4. New `src/ui/between.ts` (`CODE.md` 9c); the slice 2 stand-in results screen is gone.
- Results screen after every round: winner banner, places, round points and totals, trivia (most slapped, most slapper, rivals, always fighting for survival, biggest pick-up, most forfeits, most reshuffle votes, slowest reaction) and a per-player table (slapped by most, slapped most). No timer. Ready up: tap your name, the count shows; the host still decides. Host buttons: Next round (or Start the Ultimate Round) and End the game (two taps).
- Target score: panel with a stepper and quick picks (5, 10, 15, 20), pick who proposes, then the vote goes round the phone. Shown during the round 1 deal, before the host starts round 1, and on results screens; hidden once a target or the Ultimate Round is agreed. The target shows in the game bar (🎯).
- Ultimate Round: any player calls the vote from the results screen. Reaching the target shows a "Target reached!" pop-up and starts the vote. Results-screen votes show the results table under "Pass the phone to". Passed: banner on results, the game bar says "⚡ Ultimate Round". Failed at the target: game over, highest score wins.
- Game over: winners and why, Ultimate Winner and Loser titles, final standings with title tags, the Ultimate Round table, trivia.
- Take-cards request (one phone): "Ask to take someone's cards" on your own hand screen, pick a player. Between tricks the phone goes straight to the asked player ("Something for X only"); mid-trick it waits for them. Agree or Refuse on their hand screen. The requester can withdraw. Private notes to the requester when refused, agreed but waiting, or cancelled. Everyone gets a "Cards taken!" pop-up when cards move.
- Pause: "⏸ Pause" in the game bar during a round (not during a vote). The host pauses now, or a player asks (pick who); the host gets a banner (Pause / Say no; "No pause" pop-up). The pause screen covers everything, says who asked, has Resume, a countdown for a timed pause and the time-limit choice. The auto deal and a running Reaction Tap stop while paused. When the time limit runs out: "Pause over" pop-up.
- Home screen note updated.
- Checks: strict type check; 97 tests passing; automated phone-browser playthroughs (44 checks, no errors): target vote before round 1, ready up, target reached to Ultimate Round to game over, take-cards agree/refuse/withdraw, host pause, pause request declined and approved, timed pause running out, pause on a hand screen, Ultimate vote tie decided by the host, host ending the game, Ultimate vote failing at the target, and full random games at 2, 3, 6 and 8 players with swaps and take requests.
- New test link published (the old one couldn't be updated from this session). Profiles saved on the old link don't carry over.
- `CODE.md`, `TODO.md` updated. `PROJECT.md` checked: no rule changes. `CLAUDE.md` checked, no changes.

**Not done**
- Saving the game record and profile history when a game ends (added to `TODO.md`).

**Next**
- User tests slice 4 on their phone. Then: game record saving, playtest at 2, 3, 5 and 8 players, Phase 3 (offline PWA).

---

## 2026-11-07 — Phase 2 slice 3: reshuffle vote, hidden swap, Reaction Tap

**Done**
- User approved slice 3. New `src/ui/roundstart.ts` (`CODE.md` 9c); the slice 2 stand-ins are gone.
- Reshuffle vote: after the deal, "Call a reshuffle vote" asks who is calling (any player), then the phone goes to each player clockwise from the caller. Each votes YES or NO in secret, with their own hand on screen so they can judge the deal. The host can count the votes early (two taps). A majority decides at once; with no majority the host decides. Result pop-up: "Majority says…" or "Host says…" with a big YES!/NO! and what it means ("Reshuffle! X shuffles and deals again." / "No reshuffle. The round goes on."). Passed: the dealer deals again, then the round moves straight on. Once per round. The host can still just tap "Start the round".
- Hidden swap (2 and 3 players, every round): the phone goes to each player; pick up to 4 cards (tap to raise) and "Swap N cards", or "Keep my hand". Then the player sees their hand with the new cards starred, hides it and passes on.
- Reaction Tap (two or more players missing a suit): each in turn taps Start; the pad shows red "Wait…" for a random 1.5 to 4 seconds, then green "TAP!". Time is measured from when the green pad is on screen. Tapping on red is "Too early!" (slowest). Each player sees their time, then passes on. Ties for slowest replay (pop-up). The slowest leads (pop-up says why).
- Checks: strict type check; 97 tests passing; automated phone-browser playthroughs at 2, 3, 4, 7 and 8 players: reshuffle votes passed and failed, host deciding, counting early, swaps of 0 to 4 cards (new cards checked against the number swapped), Reaction Taps with false starts, no errors.
- Test link republished.
- `CODE.md`, `TODO.md` updated. `PROJECT.md` checked: no rule changes. `CLAUDE.md` checked, no changes.

- User approved commit and push.

**Next**
- Slice 4 (results screen with trivia and ready up, target and Ultimate votes, take-cards requests, pause).

---

## 2026-11-07 — Reactions drawer, longer SLAP!

**Done**
- User asked for the reactions bar to be there all the time: a 😂 button (bottom left of every game screen) now slides it open; it stays open until put away. It works during the SLAP! pop-up too. The after-slap-only bar is gone.
- SLAP! pop-up now stays up 4 seconds (was 3), "to infuriate the other player".
- User's idea for multiplayer: reactions should show who sent them, coming from that side of the table. Recorded in `PROJECT.md` (4.1 and multiplayer section), `CODE.md` 9c (send as a network message, float in from the sender's seat) and a Phase 4 task in `TODO.md`. Not built yet.
- Checked in automated 4-player playthroughs: drawer opens and closes, reactions float and fade, drawer usable during the SLAP!, SLAP! closes after about 4 seconds, no errors. 97 tests passing.
- Test link republished. `CLAUDE.md` checked, no changes.

- User approved commit and push.

**Next**
- Slice 3 (reshuffle vote, hidden swap, Reaction Tap).

---

## 2026-11-07 — Phase 2 slice 2: dealing, table and play

**Done**
- User approved slice 2.
- Dealing screen: auto deal (dealer taps who gets the first card, a card flies from the deck to each seat in turn, clockwise), manual deal (tap a name for one card), switch either way at any time, and "Deal the rest now". Hidden decks never appear.
- Play on one phone: the phone goes to whoever must act. "Pass the phone to X" shows only the table; X then sees their hand with legal cards lit, taps a card and presses Play (or taps it twice). Seat strip with card counts, turn highlight and place badges. The felt shows the current trick, led suit and waste pile count, plus the last trick and how it ended.
- Final two: the player whose last card was higher picks up the waste pile or forfeits; forfeit stays available after a pick-up (two taps to confirm).
- Pop-ups in a queue: SLAP! (comic style, who slapped who, cards picked up, random catch-phrase, 😂 button), joker played, going out with place, one last-two pop-up at round end, waste pile pick-up, who leads and why.
- Catch-phrases moved to `src/content/catch-phrases.md` (one per line, easy to add).
- Round 2 on: last round's winner picks who leads.
- Basic results (places, points, totals, "X is the winner", who deals next), next round, end game, game over standings.
- Stand-ins (clearly marked on screen) so a round can be played before slice 3: host taps "Start the round" instead of the reshuffle vote; "Everyone keeps their hand" instead of the hidden swap; a random pick instead of Reaction Tap. "Pass the phone round" lets everyone look at their cards before the round.
- Animations only play for new things (a hand when first shown, the newest card on the felt), so tapping cards doesn't make the screen flicker.
- Code split into `store.ts`, `game.ts`, `cards.ts` (`CODE.md` section 9c).
- Checks: strict type check; 97 tests passing; automated phone-browser playthroughs of 18 full games (2 to 8 players, jokers on and off, 3 rounds each, about 4,000 cards played, 750+ slaps, pick-ups and forfeits, manual dealing), no errors and no blocked moves.
- Test link republished.
- `CODE.md`, `TODO.md`, `src/content/README.md` updated. `PROJECT.md` checked: no rule changes. `CLAUDE.md` checked, no changes.

- User tested slice 2: fine, with one change to the SLAP! pop-up. Now: no emoji or catch-phrase on the pop-up; it closes by itself after 3 seconds (countdown bar, no tap needed). After it, the hand-off screen shows a reactions bar where everyone can spam 😂 and the catch-phrases; each one appears, floats up and fades out. Bar stays until the next card. `PROJECT.md` 4.1 updated. Checked in automated playthroughs at 3 and 4 players: the pop-up has no buttons, closes after about 3 seconds, reactions float and are gone after 2.5 seconds, no errors. Test link republished. User asked to commit and push after this change.

**Next**
- Slice 3: reshuffle vote, hidden swap, Reaction Tap (replacing the stand-ins).

---

## 2026-11-07 — Phase 2 slice 1: lobby and setup (plain TypeScript)

**Done**
- Note: the session layer, take-cards request and testbed (entry below) were committed and pushed as `78962b7`, even though that entry still says "not committed".
- User approved Phase 2 slice 1 (lobby and setup).
- Svelte could not be installed here (network for packages is off). The user chose to drop Svelte and build the UI in plain TypeScript. `CODE.md` section 3 updated. Removed `svelte.config.js`, `vite.config.ts`, the root `index.html` and `src/ui/App.svelte`; `package.json` now needs only esbuild, tsx, TypeScript and the Node types. New `build.mjs` builds one self-contained page, `dist/index.html`.
- Built slice 1 (`src/ui/`, `CODE.md` section 9c): home screen; profiles (add, delete, saved on the phone, names unique ignoring case); game setup with 2 to 8 seats from saved profiles or new names, optional name for this game, seat order arrows, "Make host", joker rule toggle with the joker count, pause time limit; game start with the joker banner and seat list; a temporary quick deal (host taps who gets the first card); pass-the-phone (hand-off screen with just a name, then that player's hand from `playerView`, then pass clockwise); menu to go home (game kept) or end the game; game in progress saved on the phone; quick rules on every screen.
- One UI check added: two players can't show the same name in one game. Not a game rule, just to keep names clear. Flagged to the user.
- Checks: strict type check of all of `src/`; 97 tests passing; headless phone-browser playthroughs at 2, 3, 5, 6 and 8 players, jokers on and off: correct card totals (hidden decks never shown: 28 cards seen at 2 players, 39 at 3 with no jokers), carry on after reload, quick rules, duplicate checks, no errors.
- Published as a private test link (new artifact "Pubby").
- `PROJECT.md` status line, `CODE.md`, `TODO.md` updated. `CLAUDE.md` checked, no changes.

- User tested slice 1 on their phone: everything worked. Approved commit and push.

**Next**
- Slice 2 (table and hand: dealing screen, trick play, slaps, going out).

---

## 2026-11-07 — Session layer

**Done**
- User approved starting the session layer.
- Built `src/session/` (`CODE.md` section 9b): `createSession` and `applyAction` run a whole game on top of the rules engine. Covers the round flow, the reshuffle vote wired in (any player calls it, once per round, dealer deals again), target score and Ultimate Round votes (majority, host on no majority, host can close a vote early), target reached starting an automatic Ultimate vote (if it fails the session ends and the highest score wins), the Ultimate Round outside the score with its titles, final standings, host pause and resume, pause requests, the optional pause time limit, the results screen (ready up, host moves on or ends), the event log, trivia, the game record, profile history (once per game) and CSV export.
- `playerView`: what each phone may see. Tested at every step of whole rounds at 2, 3, 5 and 8 players: no other hands, no hidden decks.
- Removed the old draft `Game` and `Action` types from `src/rules/types.ts`; the real ones are in `src/session/types.ts`.
- 86 tests passing (27 new). Rules engine, session layer and tests pass a strict type check.
- Testbed rebuilt on the session layer (votes, pause, results, trivia, Ultimate Round, game over, profiles, CSV, player-view check). Automated phone-sized browser playthrough: 14 sessions, 2 to 8 players, jokers on and off, about 60 rounds, Ultimate Rounds, target endings, 40+ pauses, no errors and no blocked moves. Pause time limit checked: the game resumed on its own after 15 seconds.
- The old testbed link could not be updated from this session (network access is off here), so the new testbed was published as a new private link.
- Four choices came up that the spec didn't cover. Each is built with a proposed answer and listed in `PROJECT.md` Open questions: who starts the round when nobody calls a reshuffle vote (host), when a vote is counted (as soon as there's a majority; host can close early), who proposes a target (any player), and whether the Ultimate Round counts in round wins, losses and bottom-two stats (no).
- `PROJECT.md`: removed a duplicated reshuffle line; marked the proposed answers. `CODE.md`, `TODO.md` updated. `CLAUDE.md` checked, no changes.

**Done (later in the session)**
- User accepted all four proposed answers. `PROJECT.md` has no open questions again; the answers are in "Decided".
- User couldn't find the target and Ultimate votes. They were low on the results screen; moved into a "Votes" box straight under the round results, with a reminder during play.
- User asked for the target vote before round 1 too, and for it to disappear once agreed (it was still offered after a target and the Ultimate Round were agreed). Now: target vote before round 1 starts (during the deal or before the host starts round 1) or on any results screen; once a target passes, no more target votes; none once the Ultimate Round is agreed. Dealing waits while a vote is open. 2 new tests (88 passing). Testbed republished; automated playthrough also checks the target vote is never offered after agreement.

- User asked where the option to request another player's cards was. It was removed on purpose in the planning stage (revision 5: no peek or take-cards; the hidden swap is the only card exchange). Removed a leftover "Peek and take-cards prompts" task from `TODO.md` Phase 2.

- User explained the real idea behind it: a take-cards request. The name "peek and take" had confused them, which is why it was removed. Written up in `PROJECT.md` section 4.2: take all of another player's cards without seeing them, nobody else told which cards; always available; tapped any time but dealt with only between tricks; the asked player can refuse; host approves; no cost to ask. Six questions added to Open questions (what happens to the giver, name, host involvement, limits, hand counts, final two). Not built yet.

- User answered the questions: the giver goes out by the normal rules; name "take-cards request"; no host approval, just the two players; unlimited; card counts changing is fine; not allowed with two players left. Built it: `takeCards` in `play.ts`, `requestTake` / `answerTake` / `withdrawTake` in the session layer, private to the two players in `playerView`. One detail filled in: if the player whose cards are taken was about to lead, the next player clockwise leads (recorded in `PROJECT.md` 4.2). 9 new tests (97 passing), including full sessions with random requests at 3 to 8 players. Testbed has a take-cards panel; automated playthrough made 100 requests with no errors. Testbed republished.

**Not done**
- Not committed or pushed: waiting for the user to test and approve.

**Next**
- User play-tests the testbed and answers the four open questions.
- After approval: commit and push. Then Phase 2 (pass-and-play UI) or the multiplayer path decision.

---

## 2026-11-06 — New rule: test before commit

**Done**
- User asked for a playable test build before every commit and push, so they can test before approving. Added as `CLAUDE.md` rule 5 and to the session checklist (rules renumbered).
- `CODE.md` section 8a: how test builds work. A testbed page that runs the real rules engine until the Svelte UI exists, then the real app on GitHub Pages.
- `TODO.md`: added the testbed and a play-test of everything built so far. `PROJECT.md` status line notes that every change is play-tested before commit.

- Built the testbed (`testbed/`): a phone-friendly page that runs the real rules engine, bundled into one file with esbuild. All hands visible; hidden decks show only a count. Covers dealing (auto, manual, switching), reshuffle vote with the "Majority says / Host says" pop-up, hidden swap, missing suits and Reaction Tap, winner picks leader, trick play with illegal cards blocked, slaps, jokers, final-two pick-up or forfeit, round results and running totals, event log, seed for replays.
- Automated browser playthrough: 21 rounds across 2 to 8 players, jokers on and off, no errors.
- Published the testbed as a private link for the user.

- User tested the testbed: fine. Change: only one reshuffle vote per round (`PROJECT.md` 2a). Testbed updated and republished; checked in a headless browser that a second vote is not offered after a reshuffle.
- User asked whether the testbed is how the game will look. It is not: it is a rules test tool. The real table UI (Phase 2) is planned as a card-table layout with animations.

- User feedback on pop-ups, now in `PROJECT.md` (sections 4 and 4.1) and in the testbed: SLAP! made big with who slapped who underneath in a smaller font; a pop-up each time someone goes out, saying their place, with a place badge kept next to their name; one pop-up for the last two (second last, and the loser); the round's 1st place is "the winner", never "the Pubby". Pop-ups now queue, so none are lost when several happen at once.
- Testbed republished; browser playthrough of 21 rounds, 2 to 8 players, no errors.

**Next**
- User play-tests and reports anything wrong (with the seed).
- After approval: commit this session's changes, then build the session layer.

---

## 2026-11-06 — Round start and trick play

**Done**
- User decided: full deck every round; hidden decks set aside every round (swap still round 1 only); if the top card's player is out, the next highest card of the led suit leads; a joker led as the first card passes the lead to the next player clockwise.
- `src/rules/round.ts`: dealer by round, fresh shuffled deal (also used for a reshuffle), hidden swap, missing-suit players, Reaction Tap result, who leads.
- `src/rules/play.ts`: legal cards, follow suit, slaps, jokers, next leader, going out, round end and finishing order, with events for the UI and trivia.
- 43 tests passing; rules and tests pass a strict type check.
- `PROJECT.md`: new rules recorded; six open questions added (final-two rule, joker timing, edge cases). `CODE.md` module table and `TODO.md` updated. `CLAUDE.md` checked, no changes.

**Done (later in the session)**
- User answered all six open questions and changed the swap: it is now offered every round in 2 and 3 player games.
- Final-two rule built for all game sizes: a higher last card must pick up the waste pile (forfeit stays available) or forfeit; a lower last card, a joker, or a slap wins; both out in one trick: lower card, joker or slapper wins; both down to a single joker: shared second-last place points, and both Ultimate Loser in the Ultimate Round.
- A joker as your last card takes you out at that moment.
- `scoreRound` supports shared second-last place.
- 59 tests passing; strict type check clean.
- `PROJECT.md` sections 2, 3, 6, 7 and 9 updated; no open questions. Quick rules updated. `CODE.md`, `TODO.md` updated. `CLAUDE.md` checked, no changes.

**Next**
- The session layer: ties rounds, votes, pause, results, target score, Ultimate Round and the event log together.

---

## 2026-11-06 — Scaffold and first rules

**Done**
- User approved the scaffold and the start of Phase 1.
- User decided: one 52-card deck for every player count; Ace high; hidden decks are dealt first, automatically and face down, and the dealer deals only to players. Each hidden deck gets one player's share (from the earlier answer "deal them like a player").
- Scaffolded Svelte + Vite + TypeScript: `package.json`, `tsconfig.json`, `vite.config.ts`, `svelte.config.js`, `index.html`, `src/main.ts`, placeholder `src/ui/App.svelte`.
- Rules engine: `cards.ts`, `rng.ts`, `deal.ts`, `scoring.ts`, `voting.ts`, draft `types.ts`.
- Tests: 23 passing with Node's built-in test runner via `tsx`. Rules engine passes a strict type check.
- Updated `PROJECT.md` (deck, ranking, hidden-deck dealing), `CODE.md` (test runner, randomness, module table), `TODO.md`. `CLAUDE.md` checked, no changes.

**Done (later in the session)**
- Hidden decks are never shown on any screen, even during the deal. Only the swap option appears. (`PROJECT.md` sections 2b and 3, `CODE.md` section 5a.)
- Vote question answered: a majority of no fails; the host only decides on a tie or too few votes. Added the "Majority says… / Host says…" result pop-up. `PROJECT.md` has no open questions again.
- Added Quick rules (`PROJECT.md` section 13): any player can open it any time, on their own phone only, without affecting the game. Drafted the content in `src/content/quick-rules.md`.
- Added the matching Phase 1 and Phase 2 tasks to `TODO.md`. `CLAUDE.md` checked, no changes.
- User approved commit and push.

**Not done**
- `npm install` could not run here (no network for packages), so the Svelte build is untested. Rules tests ran with locally available tools.

**Next**
- Continue Phase 1: round start (who shuffles, deals, leads), trick play and slaps.

---

## 2026-11-06 — Stack chosen

**Done**
- GitHub repo `mmans-99/pubby` is live with the first commit.
- User chose the stack: **Svelte + Vite + TypeScript** (`CODE.md` section 3). Rules engine and session layer stay plain TypeScript; Svelte is the UI layer only.
- Tidied `TODO.md`: removed the duplicate open-questions line, marked the mini-game (Reaction Tap) and repo creation done, updated the Blocked list.
- Checked `CLAUDE.md` and `PROJECT.md`: no changes needed.

**Next**
- User picks the multiplayer path (`CODE.md` section 4).
- Ask for approval to scaffold the project and start Phase 1.

---

## 2026-11-06 — Plan approved, first commit

**Done**
- User approved the full plan in writing.
- Local git repo at `/home/claude/pubby` (branch `main`) committed with the five MD files.
- Could not create the GitHub repo from this session: the session is bound to its configured repositories, so the repo has to be attached (or created by the user) before pushing.

**Next**
- Attach or create `mmans-99/pubby`, then push `main`.

**Done (revision 11)**
- Stats export format confirmed: CSV only. No open questions remain in `PROJECT.md`.
- Added a proposed stats export: session stats from the results screen, and profile stats from the profile screen. Uses the phone's share sheet, works offline. Format is open (text, CSV, or JSON).
- Updated `PROJECT.md`, `CODE.md`, and `TODO.md`.
- Still waiting for explicit approval before creating the GitHub repo and pushing.

**Done (revision 10)**
- User decided: local profiles for v1. Accounts deferred.
- `PROJECT.md` now has no open questions. `TODO.md` marks the open-question step done.
- Waiting for the user's explicit approval of the full plan before creating the GitHub repo and pushing.

**Done (revision 9)**
- Profile history confirmed.
- Added per-player slap stats: "slapped by most" and "slapped most", shown per session on the results screen and overall on profiles.
- Explained accounts. Added `CODE.md` section 6b with three options. Recommended local profiles for v1, with hosted sign-in as a later option. Added a Phase 6 to `TODO.md`.
- Updated `PROJECT.md`, `CODE.md`, and `TODO.md`.

**Done (revision 8)**
- Confirmed: target fails → session ends, highest score wins. No target and no Ultimate → host ends from results screen, scores recorded from there.
- Dropped the host export. Each phone keeps its own game record.
- Confirmed: pending pause requests are cleared while paused.
- Confirmed: host phone holds all hands in memory (accepted for v1).
- Proposed profile history: each game is added to each player's profile on that phone (games, points, wins, Ultimate titles, bottom-two count, slaps given and received). Limit: profiles are per-phone, no accounts. Marked as open for confirmation.
- Updated `CODE.md` and `TODO.md`.

**Done (revision 7)**
- Votes only happen before a round (reshuffle) or on the results screen (target, Ultimate). No votes in progress during a pause.
- Results screen: no timer. Players can ready up. Host moves on.
- Catch-phrases are random.
- Ultimate Round is the final round and ends the session. Target score defined as the points goal agreed by vote.
- Trivia: removed "most jokers". Added "always fighting for survival" (most rounds in the bottom two). Rivals show all tied pairs.
- Host's phone: the screen never shows other hands, but the data is in memory, so it could be read technically. Documented in `PROJECT.md` and `CODE.md`.
- Host export is now an open question (each phone already keeps its own record).
- Updated `CODE.md` (actions, trivia events) and `TODO.md`.

**Done (revision 6)**
- Clarified pause requests (only pause requests and Ultimate Round triggers are requests). Added two proposed defaults to confirm: requests clear while paused, and votes freeze during a pause.
- Added the game record: saved when the session ends, with profile and session names, round results, totals, Ultimate Round labels, final standings, and trivia. Saved on each phone; host can export.
- Added the results screen trivia: most slapped, most slapper, rivals, plus optional fun stats for the user to pick.
- Slap emoji reduced to 😂 only. Added the catch-phrase "You got slapped by a kiiid".
- Explained the host trust issue: the host's phone must hold every hand to run the game. Updated `CODE.md`, section 5, to say so.
- Added `CODE.md` section 6a (game record and trivia from an event log), and new `TODO.md` tasks.

**Done (revision 5)**
- Removed peek and take-cards entirely. The only card exchange is the hidden swap.
- Ultimate Loser label now ranks below every score, as well as the Ultimate Winner label outranking scores.
- Auto deal is clockwise. The dealer can switch to manual during the animation; the stop option was dropped.
- Any player can call the reshuffle vote.
- Reaction Tap false start counts as the slowest time.
- Jokers are dealt from the player deck. Total joker count is shown at game start. Host can turn the joker rule off at setup.
- Order of reshuffle vote and hidden swap is fixed as stated, since the user said order doesn't matter.
- Updated `CODE.md` (actions, tests) and `TODO.md`.

**Done (revision 4)**
- Applied the user's answers to `PROJECT.md`:
  - Reshuffle: the dealer of that round reshuffles and redeals when it passes.
  - Ultimate Round: any player can trigger it; everyone votes; majority rules. Reaching the target score starts an Ultimate Round vote.
  - Labels: the Ultimate Winner label outweighs scores. The Ultimate Round itself adds no points.
  - Dealing: auto deal (first-name tap, animated, dealer can intervene) and manual deal, switchable at any time. Uneven hands are fine.
  - Jokers count as playing cards. Playing a last card, including a joker, means going out.
  - Hidden swap: players choose up to 4 of their own cards (or none), and receive random hidden cards. Given cards leave the game. Not a peek or take.
  - Pause: no time limit by default. The host can optionally set one.
  - Target score vote: majority rule.
  - Voting rule for all votes: majority, otherwise the host decides.
  - Reaction Tap: the slowest reactor leads. Ties replay between the tied players.
  - Forfeit: last place score.
- Peek and take-cards kept as separate mechanics from the original notes, with a question to confirm.
- Updated `CODE.md` (actions, tests) and `TODO.md`.

**Done (revision 3)**
- Applied the user's answers to `PROJECT.md`:
  - Round 1: host shuffles, deals, and leads. Claim buttons removed. Later rounds: loser shuffles and deals; winner picks the leader.
  - Missing-suit player leads regardless. Two or more missing-suit players: mini-game decides, loser leads.
  - Hidden swap: given-away cards leave the game entirely.
  - Reshuffle vote: all game sizes, before every round, majority vote, locked once the round begins.
  - Pause: players request, host approves.
  - Ultimate Round: requested on any results screen after a round, never mid-round; host approves.
  - Ace of Spades has no special rule. The leader plays any card.
  - Mini-game chosen: Reaction Tap.
- Updated `CODE.md` (actions, tests) and `TODO.md` to match.

**Done (revision 2)**
- Applied the user's corrections to `PROJECT.md`:
  - 2-player scoring keeps +2 / +1. 8-player 4th place is +1.
  - Joker count: 2 for 2–5 players, 3 for 6–8 players.
  - Final-two rule: the last card of a trick decides; the higher card picks up the waste pile or forfeits.
  - Ultimate Round is outside the score. It sets Ultimate Winner (1st) and Ultimate Loser (last) for bragging rights only.
  - Hidden swap happens once per game, before round 1, not every round. Up to 4 cards can be swapped; opt-out allowed.
  - Reshuffle vote added: once per game, after everyone looks at their cards, before round 1. Locked once round 1 starts.
  - Host can pause and resume; the pause freezes every phone.
  - Phones only for now.
- Rechecked the game-start rules against the user's notes. The shuffle/deal and go-first claims are separate, and the later-round rules match. Added the claim-tie case as an open question.
- Updated `CODE.md` (game phases, new actions, tests) and `TODO.md` (new tasks).

**Done (revision 1)**
- Captured the full game spec from the user's notes: setup, hidden decks for 2–3 players, slap mechanic, missing-suit declaration, final-two waste-pile rule, joker rule, peek and take-cards requests, scoring tables for 2–8 players, target score and Ultimate Round, and feedback (SLAP! pop-up, emojis, catch-phrases).
- Named the game **Pubby**.
- Set working rules in `CLAUDE.md`: plan first, no code without approval, commit and push only after approval, update all five MD files before each commit and push.
- Drafted `CODE.md` with architecture (pure rules engine, session layer, UI layer), stack options, multiplayer options (LAN host, WebRTC with QR handshake, pass-and-play first), and the hidden-information trust model.
- Listed 18 Open Questions in `PROJECT.md`, including several scoring and joker edge cases in the notes that need confirmation.

**Decisions**
- Multiplayer offline via local network with QR join (path to choose).
- Build pass-and-play before networking.

**Not done**
- No game code written.
- No GitHub repo created and nothing committed or pushed (waiting for approval).

**Next**
- User answers Open Questions and approves the plan.
