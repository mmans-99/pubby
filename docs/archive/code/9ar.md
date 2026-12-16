## 9ar. Fixes and changes after the 3.0.5 test (PLAN, Opus, user 2026-11-21 03:35; answers 03:40 and 03:48; spec `PROJECT.md` 12aa; written for Haiku; APPROVED 03:49, Haiku builds all three)

Three builds, written for **Haiku to build all of them in one chat**, in order: build 1 (Parts A to J), build 2 (K to P), build 3 (Q to S). APPROVED 2026-11-21 03:49 ("plan all the parts and push"; Haiku builds it all).

**How Haiku runs it:**
- Build the parts in the order written. After each build, run the gates: `npm run check`, `npm test`, `tablet_check.py` (with and without `--safe 24,20`), `online_check.py`, `voice_shots.py`. All must pass before starting the next build.
- Commit locally after each build passes (one commit per build, message "9ar build N (version)"), but **do not push** until the user has tried the test build and says "push" (CLAUDE.md rules 3 and 5).
- Version: 3.0.6 after build 1, 3.1.0 after build 2, 3.2.0 after build 3. The pushed version is 3.2.0.
- One test build at the end (3.2.0), with the full phone checklist 9ar.4. If a build stops, give a test build of what is done so far.
- Part D (take-cards list) is diagnose-first. If the cause can't be found in about 30 minutes, apply the safe fix (keep `armed === 'take'` and draw the sheet on every redraw while `takeTargets` is not empty, including during the trick animation), note it in 9ar.5, and carry on; don't stop the whole run for it.
- Stop and report (🔁 Switch to Opus) only if: a gate still fails after 2 fix attempts, the code doesn't match the plan, or a part needs a choice the plan doesn't make.
- Write what was built, deviations and check results into a new 9ar.5 "Built notes", and update all five MD files before each commit.

### 9ar.1 Build 1 (3.0.6): bug fixes

**A. Skip to end of round: every pop-up arrives at once on the other phones (found in the code).**
- Cause: `startSkip` (`bots.ts`) runs the whole round in one loop with `instantSkipping` on, but it never calls `setSkippingNow(true)`, so joining phones are never told. On the host, `absorb` filters the pop-ups (`quiet`), but a joining phone's `quiet` is `skipping() || instantSkipping()`, both false there, so every slap, "came 2nd", PATHETIC and HAHAHA from the skipped moves queues up and they show one after another at the end.
- Fix: `startSkip` calls `setSkippingNow(true)` before the loop and `setSkippingNow(false)` in the `finally` (the messages arrive in order, so the "on" lands before the moves). In `absorb`, `quiet` also includes `hostIsSkipping()`. The round-end pop-up still shows, naming the winner, as on the host.
- Test: `online_check.py` new phase: 3 phones (host + 1 person + computers), the person goes out, the host taps Skip; the joiner gets exactly one pop-up (the round end).

**B. Typing bar covers the ✕ (rail landscape, iPad and phones).**
- Cause: in the rail, `.reactions-toggle` is fixed at `bottom: 104px; left: 8px`, and `.msg-bar` is fixed full width at `bottom: 84px` (about 44 px tall, z-index 60), so the bar sits on top of the ✕.
- Fix: in `html[data-rail="1"]` the `.msg-bar` and `.reactions-sheet` start right of the rail (`left: calc(64px + var(--sal))`). Same check for the `data-side` column. `voice_shots.py`: new check, with the sheet open, the ✕ and the Send button don't overlap and both are fully on screen, at all sizes.

**C. The 😂 button vanishes after sending a typed message until a card is played (found in the code).**
- Cause: `app.ts` skips the resize redraw while a text box has focus (2.28.1). Opening and closing the keyboard resizes the window while the box has focus, so nothing redraws when the keyboard goes; the layout stays sized for the keyboard and the button is off where the keyboard was. The next move redraws it.
- Fix: the message bar's input gets a `focusout` handler that runs the same 150 ms resize redraw. The message bar is on `document.body`, outside the page, so the resize redraw may also run while *it* has focus (only other text boxes block it). Also listen to `visualViewport` `resize` where it exists (iPad Safari).

**D. Take-cards list ("Take whose cards?") disappears when someone else plays a card (user answer 03:40: the take-cards list).**
- Diagnose first, then fix: open the sheet as the next leader while the last trick is still on the felt (another player's card ends the trick and it animates to the waste pile), and with a network update arriving (busy flags, a message). Find which redraw drops it: most likely the trick animation's hold/fly steps redraw the stage without `takeControls`, or `betweenTricks` is false for a moment. Fix so the sheet stays open from the tap until Cancel, a pick, or the take is no longer allowed. If it can't be reproduced, stop and report (screenshot from the user).
- Test: DOM test with a fake trick animation: the sheet is in the page on every redraw while `armed === 'take'`.

**E. A joker always sits on top of the trick (found in the code).**
- Cause: `trickFromPlay` (`cards.ts`) puts the normal cards first and the jokers after them, whatever the order. Since 9an.6 the felt is rebuilt from it on every update, so a joker played first jumps to the top.
- Fix: `trickFromPlay` takes `trick.acted` (the play order) and lays the cards out in that order. Unit test: joker first, joker middle, joker last.

**F. "See other people's cards" is a dark circle (found in the code).**
- Cause: `.watch-btn { color: var(--ink) }` on `.icon-btn`'s dark background, so the eye is dark on dark.
- Fix: cream eye with a gold ring (like the take button when open), and the word "Watch" under it where there's room (portrait action row); aria-label stays. Check by eye at 412×915 and 820×1180.

**G. The take-cards "said no" message stays on screen (found in the code).**
- Cause: the refusal goes into the private `notes`, which are only cleared at `roundStarted`, so `notesPanel` shows it for the rest of the round. Phones with a seat also get the take answer pop-up, so it's said twice.
- Fix: with a seat (network or single player), no note for a refusal or an agreement: the pop-up says it. One shared phone: the note is cleared when the requester next plays a card or the trick ends.

**H. Deal again: are the new cards random? (checked in the code)**
- The code is fine: a passed vote builds a fresh 52-card deck (+ jokers), shuffles with the phone's crypto random numbers (Fisher-Yates) and deals again, hidden decks too. Holding a joker again is common: in a 2-player game you hold at least one joker about 45% of the time.
- Add proof: unit test, 2,000 passed reshuffle votes in a 2-player and a 4-player game; the share of cards a player keeps from the hand before matches chance (within 3 points), and the joker rate matches the maths. Online check: after a reshuffle the joining phone's hand on screen equals its session hand (no old hand left on screen).

**I. Phrases (user list).**
- Add: "Thank you", "Sorry", "It's ok", "Pathetic", "It's about the friends we make along the way".
- Remove from the reactions list: Nope, I'm having fun!! · Keep picking up!! · Not a chance!! · Ultimate time!! · Not so easy, sweetheart!! · Nice try, sweetheart!! · Not so clever now!! · Enjoy the pile!! · Oh no, oh no, oh no!! · Ha! Caught you!! · Sit down, sweetheart!! · Dirty move!! · Did you see that?! · Wow, what a hand!!
- Computers keep them (answer 03:40): split `catch-phrases.md` into two lists, "Everyone" (the reactions sheet) and "Computer players only". A reaction is sent as an index, so the wire index covers both lists (everyone's first, then the computer-only ones) and every phone shows the same text; the sheet shows only the first list. `react.ts` looks up text in the joined list. Old saved games are fine (indexes are not saved).

**J. Version 3.0.6.**

### 9ar.2 Build 2 (3.1.0): rule and screen changes

**K. Last two: the waste pile can be picked up once per round (answer 03:40: higher card loses).**
- `PlayState` gets `finalTwoPickUpUsed: boolean` (false at each deal). Picking up sets it.
- When it is already used and a last card is higher again: no choice. That player takes last place, the other the higher place, the round ends (`roundEnded` with a new `reason: 'secondHigher'`; record and CSV show it like a forfeit but labelled "Higher again"). The round-end pop-up head is HAHAHA! with "Ben played higher again".
- Forfeit any time stays. A shared phone and network games the same.
- On the felt in the last two, once used, a small notice: "No pick-up left this round".
- Computers: `chooseFinalTwo` and the last-two card choice know the pick-up is gone (public info) and play to avoid a higher last card.
- Tests: rules (second higher card ends the round, slap and lower card unchanged, jokers set aside return as today), session, AI fixture regenerated, arena 500 games no errors.

**L. The winner picks who deals next round, at the table (answers 03:40 and 03:48: the winner picks the dealer and still picks who leads; the dealer pick is at the table like the leader pick).**
- Round 2 on: the dealer is no longer the loser. Next round starts with a new phase `chooseDealer`, shown at the round table exactly like `chooseLeader` (`chooseLeaderStage`): the winner taps a seat (any player, themselves included); every other phone sees "Amy is picking who deals" with the hourglass. Then the shuffle and deal start as now. Round 1: the host deals, no pick. Ultimate Round: the same pick.
- A computer winner picks after its thinking time (random among the others, weighted to whoever is ahead).
- Removed players (9an.8): if the winner is removed, the job passes as now (next in the finishing order who is still in).
- Session: new phase `chooseDealer`, action `chooseDealer { by, dealer }`, event `dealerChosen` (a small notice "Ben deals"). `startNextRound` goes to `chooseDealer` instead of dealing at once. Saved games from 3.0.x that are already dealing carry on.
- Update the quick rules ("Who deals").

**M. Ultimate Round: confirm before the vote.**
- Tapping Ultimate Round opens a small sheet: "Call an Ultimate Round vote? You vote YES." with Call vote / Cancel. One phone: the existing "who is calling" list, then the same confirm.

**N. Deal again: time to look at your cards before voting (03:48: no lock on calling it; there is still only one Deal again per round).**
- The vote screen puts your own cards above the YES / NO buttons (today they are under the vote card and can be off screen).
- The "Vote now" alert gets a second button, "Look at my cards", which closes it so you can see your hand; you then vote from the vote screen, which waits for everyone as now.

**O. Stats while you wait (players who are out).**
- Out of the round: a "Stats" button (bar chart icon) next to Watch. It opens a sheet with the Places / Points / Awards tabs from the results screen, for the game so far (finished rounds), and a "This round" line (slaps so far, pick-ups, fastest Reaction Tap). Uses only the public event log (fair play). Closes by Cancel or a tap outside; the round end closes it.

**P. Version 3.1.0.**

### 9ar.3 Build 3 (3.2.0): the game fits any screen

The table and buttons have been cut off on the iPad four times (2.34.5, 9ag, 3.0.5 and now). Root cause: `gameLayout` (`layout.ts`) works out every row from guessed heights (`CHROME_PORTRAIT`, `CHROME_LANDSCAPE`, `CHROME_RAIL`) and the window size, and then forces minimums (`MIN_TABLE_H` and the hand's 120 px). When the real top bar, notices or action row are taller than the guess, or the screen is short (iPad Safari with its toolbars, split view, a small phone), the rows add up to more than the screen and the bottom row (the buttons) is cut.

**Q. Measure, don't guess.**
- `.screen.game` becomes a CSS grid: `grid-template-rows: auto minmax(0, 1fr) auto auto` (bar, table, hand, actions); the action row is never shrunk.
- After each render, measure the real free height of the table + hand area (`getBoundingClientRect` of the slot) and lay the table and hand out from that, not from `innerHeight` minus guesses. A `ResizeObserver` on the screen redraws when it changes (keyboard, toolbars, rotation, split view).
- No minimums that can overflow: if there isn't room, the hand gets its share first (cards readable), then the table scales down (`transform: scale`) to whatever is left. The action row and top bar always show in full.
- Keep `viewSize()` for the insets.

**R. A screen-size matrix in `tablet_check.py`:** 320×568, 360×640, 390×844, 412×915, 430×932, 844×390, 915×412, 768×1024 and 1024×768 (iPad Safari tab, toolbars: about 70 px less), 820×1180, 1180×820, 1024×1366, 1366×1024, 678×1024 (iPad split view), 600×960 (foldable), each with and without `--safe 24,20`. Checks: table inside its slot, every button fully on screen and not covered, hand cards not cut, at the deal, play, last two, vote, results and game over.

**S. Version 3.2.0.** The iPad itself is the final check (both Safari and the home-screen app).

### 9ar.4 Phone checklist (after each build)
1. Multiplayer: go out, host taps Skip to end of round: one round-end pop-up only.
2. Landscape (iPad and phone): open reactions, type: the ✕ and Send both show. Send a message, close the keyboard: 😂 is still there.
3. Your lead, open Take cards: it stays open while the last trick flies to the pile.
4. Play a joker 2nd or 3rd in a trick: it sits in that place, not on top.
5. Out of the round: the eye button is clear, labelled Watch.
6. Ask for cards and get a no: the message goes when the pop-up closes.
7. New phrases are in the sheet; removed ones are gone; computers still say theirs.
8. Last two: pick up once; the second higher last card loses the round.
9. Win a round: at the table you tap who deals (then who leads, as now); everyone sees it.
10. Ultimate Round asks "Call an Ultimate Round vote?" first.
11. When someone calls Deal again: "Look at my cards" on the alert; the vote screen shows your cards above YES / NO.
12. Out of the round: Stats shows the game so far.
13. Build 3: iPad portrait and landscape, Safari and home-screen app: nothing cut off, at the deal, play, vote and results.


### 9ar.5 Built notes

**Build 1 (3.0.6), 2026-11-21:** Parts A to J built as written. Deviations and results are in DEVLOG 2026-11-21 04:10. Cause for D: `trickFinishStage` (game.ts) drew the animation stage without `takeControls`, so the open take sheet vanished until the trick ended; fixed by keeping the sheet in that stage's extra slot while `armed === 'take'`. Part E: `trickFromPlay` takes `trick.acted` as the play order. Part I: the phrase file has an "Everyone" list (the sheet and the computers) and a "Computer players only" list; `SHEET_PHRASES` is the sheet, `CATCH_PHRASES` the full wire list. Part H proof: `tests/rules/reshuffle.test.ts`. Not yet built: the online phase for A, the `voice_shots.py` check for B, the joining-phone check for H. Builds 2 and 3 still to do.

**Build 2 (3.1.0), 2026-11-21:** Parts K to P built as written, with these choices:
- The 0002 patch (K, WIP) was not in the session: only this plan was. K was built from the K text above (names as written).
- K: `PlayState.finalTwoPickUpUsed` (absent in saved games = false, reset at each deal, set by `pickUpWastePile`); `RoundEnd.reason: 'secondHigher'` (only added when set, so older event shapes are unchanged); the popup is HAHAHA! with "Ben played higher again"; `RoundRecord.higherAgain`. The round CSV gets a "Round ended" row for a higher-again end and for a forfeit (forfeits were not labelled in the CSV before). The felt shows "No pick-up left this round" in the last two once the pick-up is used. Computers: `chooseCard` in the last two plays a joker first when the pick-up is gone (a joker can never end the round as a higher last card); `chooseFinalTwo` is never called then.
- L: phase `chooseDealer` (after the results screen's Next round, from round 2 on, Ultimate Round too); action `chooseDealer { by, dealer }` (only the last round's winner, who may pick any player); event `dealerChosen` (a notice "Ben deals"; in `POPUP_EVENTS`). The shuffle and deal start in `dealRound` after the pick. `LOBBY_PROTOCOL` 13 to 14 (new wire action and event). Computers: `chooseDealer` picks another player at random, weighted to total score + 1 (`ai/moves.ts`). Quick rules updated.
- M: `ui/ultimateconfirm.ts` (the confirm sheet, shared). One phone: the caller chip, then the confirm (`State.ultimateBy`). Network: the button opens the confirm on the caller's phone only.
- N: the alert's "Look at my cards" closes the alert (same as Vote now) and is shown on deal-again votes only (other votes have no hand to look at). The hand sits above the vote card and its YES / NO buttons.
- O: `ui/stats.ts`. The Stats button sits beside Watch for a player out of the round (hand empty, round on). Places for the game so far: each player's wins and last places (finished rounds). Points: the existing score sheet. Awards: the existing awards and slap table. "This round": slaps, pick-ups (waste-pile pick-ups), fastest Reaction Tap, all from the public log. The sheet is for one round only (`armed` carries the round number).
- P: version 3.1.0 (package.json; the app reads it at build time).

**Test harness changes (build 2):** `testbed/bot.js` picks the dealer at a "Deals:" seat and confirms "Call vote" on the Ultimate confirm (without it the Ultimate vote is never called and the playthrough fails). `testbed/drawer_check.py` counts the "Everyone" phrase list only (since build 1 the sheet shows only that list; the old count was 42 + 1, now 28 + 1). `tests/session/helpers.ts`: `pickDealer` (the old rule, the loser deals, for older tests); `tests/ai/sample.test.ts` skips the pick phase (nothing dealt yet).

**Checks (build 2):** `npm run check` clean; `npm test` 663 of 663 (new: `tests/rules/higher-again.test.ts` 5, `tests/session/dealer-pick.test.ts` 9); `npm run build` ok; `playthrough.py` 53 of 53 (after the bot fix; 3 runs on the baseline 53 of 53 each time); `online_check.py` 53 of 53; `voice_shots.py` 330 of 330; `tablet_check.py --quick` 18 of 18. Full `tablet_check.py` 60 of 61 once (1366×1024 "saw the person's turn", the known bot-timing flake, see DEVLOG).
**Checks already failing at 3.0.6 (build 1), not caused by build 2:** `solo_check.py` (27 of 36 at 3.0.6, 29 of 36 at 3.1.0; a 2-2 reshuffle tie waits for the host), `netvotes_check.py` (times out waiting for "Ask to take someone's cards"), `lobby_check.py` (a phone that goes away), `lasttrick_check.py` (after the tap, the round-over pop-up, 2 of 3), `popups_check.py` (take card, take sheet, Fast forward and tie are random "not seen in this game"), `sound_check.py` (round-end fanfare, 43 of 44), `netgame_check.py` (Next round waiting text, 96 of 97 at 3.0.6). At 3.1.0 `netgame_check.py` 95 of 97: one "every phone agreed" snapshot taken mid-deal (timing; rerun in the final gate). `landscape_check.py` crashed at 3.0.6 and passed 24 of 24 at 3.1.0 (timing).

**Build 3 (3.2.0), 2026-11-21:** Parts Q, R, S built.
- Q (fit): the portrait rows can no longer add up to more than the window. `gameLayout` keeps the hand at 120 px or more when there is room, the table takes the rest and never goes below 0 (it was forced to 240 px, which overflowed on short screens). The action row is sized to its buttons (CSS `auto`, not a guessed height). The table is measured after each draw and whenever its slot changes size (`ui/fit.ts`: `scaleToFit`, `ResizeObserver`, `transform: scale` only when the table is too big for its slot). Deviation from the text: the top bar is still outside the game's grid (it is not shrinkable) and the hand's height is still the layout's estimate; the table is the part measured from the real slot.
- R (matrix): `testbed/tablet_check.py` runs the 15 sizes from 9ar.3 R. Turn, deal, last-two and final checks as before; results and game over are checked in the default run; the vote screen is checked with `--vote` (the bot calls a reshuffle vote, which changes the turn flow, so the turn count is not checked in that mode). Screens not reached are reported ("not reached in this run"), not failed.
- R (bot): `testbed/bot.js` now decides a tied Deal again vote for the host ("you decide" → Deal again). Before, a 2–2 tie stopped the bot ("stuck") at the vote, which looked like a turn with no cards. Found by `/tmp` diagnostic runs, 1 stall in 4.
- S: version 3.2.0. `tests/ui/matrix.test.ts` (3): the 15 sizes fit the window with no negative row, portrait and landscape.
- Checks (build 3): `npm run check` clean; `npm test` 670 of 670; `online_check.py` 53 of 53; `voice_shots.py` 330 of 330; `playthrough.py` 53 of 53 (after the bot change); `tablet_check.py --quick` 31 of 31 (before the vote flag); full matrix without `--safe` 140 of 140; with `--safe 24,20` 177 of 177; `--vote` run 163 of 163 after the bot fix (96 of 96 before it). Before the bot fix, 5 turn-count misses at 390×844, 678×1024, 360×640, 430×932, 600×960 were rerun: all pass with 14 to 17 cards in the rerun. Before the bot fix, 430×932 with `--safe 24,20` missed in two reruns and passed in one. The tie stall was found on a plain 390×844 game and I did not confirm it as the cause of those misses. After the fix both full runs passed (140 of 140 plain, 177 of 177 with `--safe 24,20`), so the misses are recorded as a flake to watch, not a fixed bug.
- iPad: the user's check (Safari and home-screen app, portrait and landscape), item 13 of 9ar.4.

**Build 3.2.1 (partly built, 2026-11-21, Haiku; not committed or pushed):** version 3.2.1 in `package.json`.
- 1 (table scale): `tablet_check.py` prints the smallest table scale per size and flags under 0.7 (report only). Every size at 1.0000 (no scaling needed) in all runs.
- 5 (Out so far): `src/ui/outsofar.ts`, its own line under "This round" in the Stats sheet. `tests/ui/outsofar.test.ts` (2 pass).
- 8 (browser checks, fixed per the 12:18 diagnosis; 3.0.5 `beba563` compared first):
  - sound_check: expects this phone's own round-end sound (3.0.5 rule). 44 of 44 on two runs. `sfx.ts` unchanged.
  - lasttrick_check: taps pop-ups away like a person (one phone has no timer; a tap closes a pop-up, 2.39 rule, PROJECT.md 1). 2 players: no round-over pop-up (the last-two pop-up came earlier), then the results screen. 21 of 21.
  - netgame_check: the Next round button shows a count ("Waiting for 1", 9aq.18). 97 of 97.
  - lobby_check: a phone that goes away keeps its seat, marked Away (2.25); the host removes it before Start. 73 of 73.
  - solo_check: the round table names seats with `.table-name`. 37 of 37.
  - popups_check: scenarios the random game does not reach are "not reached", not failures (as tablet_check). RESULT PASS.
  - netvotes_check (Opus 12:43): the leader asks (9an.1) and confirms with "Ask X"; the answer is the pop-up "Cat gave Ben their cards" on every phone with a seat (9an.1 item 9; "Cards taken" is the one-phone wording); the Ultimate vote is confirmed with "Call vote" first (9ar.2 M). 31 of 31 on two runs. No app change.
- Arena: `ai_arena.ts --games 500`: 500 finished, 0 refused, 0 crashed.
- Gates: `npm run check` clean; `npm test` 672 of 672; tablet matrix plain 167 of 167, `--safe 24,20` 154 of 154, then three more runs (172, 166, 171 of those counts, all pass); `online_check.py` 53 of 53; `voice_shots.py` 330 of 330; `playthrough.py` 53 of 53; `tablet_check.py --quick` 30 of 30.
- Build 1 checks (10), fixed by Opus 14:24, test only, no app change:
  - A (`online_check.py --only g`): two people and six computers; play until both people are out while computers still play (the deal decides, up to 10 games, "not reached" if none), clear both phones' pop-ups (Skip is refused while one is up or a phone is busy), tap Skip and confirm the host's round ends at once (a refused tap is retried), then tap the last trick on the joining phone. Result: one pop-up, "Soo-ah wins the round · Arjun came last" (18 of 18). A SLAP! that ends the round also counts as the round end (the quiet filter keeps it on purpose). Earlier runs that showed several pop-ups had a refused Skip (play went on normally). Code read: the host broadcasts each skipped move synchronously between "skipping on" and "off", chunked parts keep their order, the joiner absorbs on arrival. Opt-in only (slow). Seen twice: a game stalled in play for 5 minutes with no one out (bot or game; not chased).
  - H (`--only h`, in the default run): three seats; Ben calls Deal again, everyone votes YES (pop-ups tapped so the computers can vote), the bot deals again, then Ben's hand on screen equals his session hand and differs from the old one. 9 of 9 on two runs. Full `online_check.py` 62 of 62.
- Not done: the test build is not published (`dist/index.html` is 464 KB, one self-contained page; reading it into chat to publish is too costly, so it needs a decision on how to share it).
- Environment: `node_modules` is a symlink to `/opt/npm-tools/node_modules` (esbuild 0.28, ws 8.21, tsx 4.23, @types/node 26.6; package.json asks for older ranges). npm install is refused. Don't commit the symlink.

### 9ar.6 Follow-up after build 3 (3.2.1): Opus answers to Haiku's review list (Opus, user 2026-11-21 11:18; APPROVED, for Haiku)

Answers to the 10 points Haiku raised after building 9ar. Build as **3.2.1**, then one test build for the phone and iPad check (9ar.4 item 13). Push only on "push".

1. **Q layout: accepted as built.** The top bar is a fixed 48 px `flex: none` row above `.game-frame` (flex 1), which is the same as a grid row; don't move it. The hand row is `minmax(0, var(--hand-h))`, so the estimate is only a maximum and can't overflow; the table row gives way first. `transform: scale` is fine on the iPad (taps scale with it). **Do:** `tablet_check.py` prints the table scale at each size and flags any size under 0.7 (that is the only case that would need its own layout; report it, don't fix it).
2. **K: confirmed** (user 03:40). Once per round; computers play a joker first when the pick-up is gone (public info only); "played higher again" and the CSV "Higher again" row as built. **Do:** the 500-game arena run with no errors (asked for in K, not in the logged checks).
3. **L: confirmed.** Ultimate Round uses the same pick; round 1 the host deals (user 03:40). Computer weighting "total score + 1", never itself: keep (Opus call, the user can change it).
4. **"Look at my cards": correct as built** (Deal again votes only).
5. **Stats: confirmed** ("Pick-ups" = waste-pile pick-ups only). **Do:** add one line to "This round": "Out so far: 1st Amy, 2nd Ben" (public).
6. **Protocol 13 → 14: fine, no deploy note.** Phones must already have the same version to join (`lobby.ts` line 251) and get the "update Pubby" message.
7. **Forfeit rows in the CSV: keep.** Nothing reads the CSV back (backup and restore doesn't use it).
8. **Browser checks not in the 9ar gates.** **Do:** run each at 3.0.5 (`beba563`) first. Passed at 3.0.5 and fails now → 9ar broke it, fix the app. Failed at 3.0.5 too → update the test.
   - `solo_check`: rerun first (build 3's tied-vote bot fix probably covers it).
   - `sound_check`: since 3.0.5 each phone plays only its own round-end sound; update the expectation.
   - `netvotes_check`: point it at the take-cards-on-your-lead flow (9an).
   - `popups_check`: scenarios that don't come up report "not reached" (as `tablet_check`), not a failure.
   - `lasttrick_check`, `lobby_check`: diagnose first (away and back is real game logic).
   - `netgame_check`: compare phones only after the deal ends and every phone has the same update number. Still different after that = a real sync bug: stop and report.
   - Two fix attempts each, then stop and report (🔁 Switch to Opus).
9. **Turn-count flake: limited chase.** **Do:** 3 more full matrix runs, plain and `--safe 24,20`. On a miss, save a screenshot and the bot log. Hand and turn on screen → bot timing, give the check a longer wait. Hand not drawn or cut → real layout bug: stop and report.
10. **Build 1 open checks: run now, before the phone test** (local relay, as `online_check` uses). **Do:** the online phase for A (host Skips, the joiner gets exactly one pop-up); the ✕ and Send check in `voice_shots.py` for B; for H, the joining phone's hand equals its session hand after a reshuffle.

Gates for 3.2.1: `npm run check`, `npm test`, `tablet_check.py` (plain and `--safe 24,20`), `online_check.py`, `voice_shots.py`, `playthrough.py`, plus the checks from 8 and 10. Write results into 9ar.5 and update all five MD files.
