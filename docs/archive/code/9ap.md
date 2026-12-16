### 9ap Fixes after watching and computer-player play (plan 2026-11-18 18:22, Parts G and H added 19:07, Opus; target 2.38.2, for Haiku; APPROVED 19:13, build A to E, G, H; Part F parked)

**User (18:22, phone screenshot of single player, watching Tommy):** "When viewing cards, it's not in order or like that fan style." "When clicking on ask and the pop up comes up, it flashes every time someone plays a card." "They ask for others' cards too many times… they get slapped once, then ask. Sometimes, they ask a second person right away." "Sometimes, they should also choose deal again if their cards are rubbish."

**Found:**
- `watchingBlock` (`src/ui/watch.ts`) shows `v.watching.cards` in hand order in a flat `.watch-fan` row (54 px cards, overlapping). Your own hand uses `sortHand` and `fanLayout` / `fitFan` (`handBlock`, `game.ts`).
- The flash is the "Watch whose hand?" sheet (its button says **Ask**). Every redraw rebuilds it, so `.overlay` (fade) and `.sheet` (slide-up) replay each time a card is played. The take sheet and target sheet already use `sheetSeen` (9ak.1); `watch.ts` and `removesheet.ts` don't. The "X wants to watch your hand" card (`watchAskCard`) has the same problem.
- Asking (`chooseTakeAsk`, `src/ai/moves.ts`): the stuck test is `pickups >= 2 && (slapped twice by one player || my cards >= 1.5 × average)`, from trick 3. Late in a round the others hold few cards, so one slap plus one pick-up of the waste pile is enough. Hard may ask twice a round with no gap: after a refusal the asker still leads, so it asks a second player at once.
- Deal again: `chooseCallVote` calls when `handBadness > 0.5 × reshuffleBar` (about 0.5). A simulation of 20,000 deals gives that in about 0.1% of hands (4 to 6 players), so computers almost never call. Voting yes needs `> 0.35 × reshuffleBar`, about 1%, so a call would nearly always fail too.

**Part A: the watched hand in order, as a fan (`src/ui/watch.ts`, `game.ts`, `styles.css`).**
1. `watchingBlock(s, v, opts: { fit: number; width: number })`: cards through `sortHand` (same order as your own hand), laid out with the same fan code as `handBlock` (portrait `fitFan(n, width, fit - 8 - headH, false)`, landscape `fitFan(n, width, fit - headH, true)`, where `headH` is the height of the "Tommy's cards / Stop watching" line, about 40 px). Cards placed with `--x / --y / --rot / z-index` exactly as in `handBlock`, inside `div.hand.fan`; not tappable (no role, no click, `pointer-events: none`), not dimmed.
2. `game.ts` passes `{ fit: lay.handH, width: lay.handW }` (the values `handBlock` gets).
3. Easiest: pull the card-placing loop out of `handBlock` into a small helper `fanCards(cards, fan, decorate?)` in `game.ts` (or `cards.ts`) and use it in both, so the two fans can't drift apart.
4. `styles.css`: remove `.watch-fan` rules; keep `.watching-hand` and its head line.

**Part B: no flash on the watch pop-ups (`src/ui/watch.ts`, `removesheet.ts`).**
1. `watchSheet`: `const seen = sheetSeen('watch', open)` (import from `between.ts`), called on every redraw, open or not (so call it before the early `return null`; open = `armed === 'watch' && canAskToWatch`). Add class `seen` to the overlay and the sheet when true (as `askSheet` does). Keep separate keys for the list and the confirm view (`'watch'` and `'watch-confirm'`) so switching between them still animates once.
2. `watchAskCard`: same, key `'watch-ask'`; add `seen` to the overlay and the `.take-card`. Add CSS `.take-card.seen { animation: none; }` if `.take-card` has its own animation (check).
3. `removesheet.ts`: same pattern, key `'remove'` / `'remove-confirm'` (the host's sheet can stay open while others play).
4. Search `src/ui` for any other `overlay` built during `playing` without `seen` or `popup seen` and list it in 9ap.6 (fix only if it can stay open while cards are played).

**Part C: computer players ask less, and only after really trying (`src/ai/moves.ts`, `src/ai/memory.ts`).**
1. Memory gains `lastAskTrick: number` (trick count when I last asked, `-99` at round start; set on `takeRequested` with `requester === me`, with `m.trickCount`) and `pickupsSinceAsk: number` (reset to 0 on that event; `+1` wherever `pickups` goes up).
2. New stuck test (all levels), all of these:
   - `m.trickCount >= 6` (was 3): they play a few tricks first. (User 19:07 / 19:13: "wait a few tricks", so trick 6 stands.)
   - `m.pickups >= 3` (was 2).
   - and either someone has slapped me at least **twice**, or I hold **at least 2 × the average** of the others **and at least 8 cards** (was 1.5 ×, no minimum).
3. **Gap between asks:** no ask unless `m.trickCount - m.lastAskTrick >= 5` and, after an earlier ask this round, `m.pickupsSinceAsk >= 2`. So a refused computer never asks a second player straight away.
4. **Not every chance:** when all the above pass, ask with chance `ASK_CHANCE[level]`: easy 0.15 (replaces `EASY_ASK_CHANCE` 0.3), normal 0.4, hard 0.6. A failed roll means it plays a card this trick and can try again on a later lead.
5. `ASK_BAR` up: easy 4.0, normal 3.0, hard 2.5 (was 3.5 / 2.5 / 2.0).
6. Hard keeps 2 asks a round at most; Normal and Easy 1 (unchanged).
7. Tests (`tests/ai/`): one slap then a pick-up → no ask; asked and refused → no second ask on the next lead; asks wait until trick 6; with `rng` fixed below the chance it asks when stuck, above it doesn't. Update the existing 9an.2 tests to the new numbers.
8. Arena: Normal vs Hard as before; "Hard beats Normal" must still pass. Also log asks per round (average, all levels) before and after and put both in 9ap.6. Aim: well under 1 ask per round per computer.

**Part D: computer players call Deal again with a rubbish hand (`src/ai/moves.ts`).**
1. `chooseCallVote`: call when `handBadness(hand) > 0.25 × reshuffleBar` (was 0.5). From the simulation, about 5% of hands per computer (4 to 6 players), so with 4 computers about 1 deal in 5 gets a call. Easy: also needs `rng() < 0.5` (pass `rng` in; update `decide.ts`).
2. `chooseVote` for a reshuffle: yes when `handBadness > 0` (a worse-than-average hand; about 30 to 45% of hands), was `> 0.35 × reshuffleBar`. So a call by a computer passes some of the time, not never.
3. Unchanged: one call per deal (`canCallReshuffle`), and a computer that doesn't call keeps its cards (`chooseKeep`), so the table never waits.
4. Test: a hand of high cards (for example A, K, Q, J of mixed suits plus 10s) calls; a hand of low cards doesn't; votes follow `handBadness > 0`.
5. Optional, only if `react.ts` already has a hook for calling a vote: one line like "These cards are rubbish!!" (must be in `catch-phrases.md`). Skip if not.

**Part E: version, checks, test build (do this last, after G and H).** Build order: A, B, C, D, G, H, then E.
1. `package.json` 2.38.2. If the moves fixture test (`tests/ai/fixtures/moves-*.json`) fails from the new AI numbers, regenerate it as 9an Part J did and say so.
2. `npm run check`, `npm test`, `node build.mjs`; browser: single player vs 4 computers, go out early, tap the eye, leave the sheet open while computers play (no flash); watch a player: cards sorted like your own hand, in a fan.
3. Publish the private test build and give the user 9ap.7.

**Part G (user 19:07): pop-ups close by themselves after 5 seconds, at the same time on every phone (replaces "tap anywhere to close", 9ai.1).**
Only pop-ups with **no decision** (SLAP!, HAHAHA!, Pathetic, Ultimate Badboy, came 1st / 2nd, vote called alert, vote result, take result, "Ben said no", lead notice, last two, info). Pop-ups that need an answer (votes, Give / Refuse, Show my cards / Refuse, final-two choice, choose leader) are unchanged.
1. `game.ts`: `POPUP_SHOW_MS = 5000` for every no-decision pop-up (`popupMs`, and `LEAD_MS` for the lead notice). `autoClosing()` is true for them always, not only during Fast forward / Skip, so the countdown bar shows and the timer in `afterRender` closes them. Fast forward keeps its shorter times.
2. No tap to close: remove the "Tap anywhere to close" line (`tapHint`) and the tap handler on those pop-ups.
3. **Same moment everywhere:** each pop-up gets `at`, the host's time of the event (the host stamps `hostNow` on every update; a joining phone uses `hostNow()` with `clockOffset`, already in `netplay.ts`). A pop-up closes at `at + 5000` host time, so phones close together (within the clock error). A pop-up queued behind another starts when the one before it ends (`at` = previous end). One phone and single player: `at` = when it was made.
4. The game still holds while pop-ups show (9an.5 gate), so play resumes for everyone when the 5 s end. `phoneBusyNow()` stays true until the timer closes the last one, as now.
5. A phone that joins late or catches up after a gap skips pop-ups whose end time has passed (no 5 s each for old ones).
6. `PROJECT.md` 12u item 1 updated (done in the plan).
7. Checks: `popups_check.py` and `netvotes_check.py` expect taps today: change them to wait for the auto close; add a check that two phones close a SLAP! within 0.5 s of each other.

**Part H (user 19:07): Deal again once per round (reverses 2.34.6 / 9ah.2 "once per deal, as many deals as wanted").**
1. `session.ts` `afterDealStep`: keep `reshuffleUsed` when the deal is a redeal; reset it only for a round's first deal (`newRound` / `startRoundDeal`, where it is already `false`). So after one vote (passed or failed), "Deal again?" is gone for the rest of the round.
2. Fail message stays "Only one reshuffle vote per round" (was "…per deal").
3. After a passed vote, the before-the-round screen still comes back (Look at cards / Keep / Start), without "Deal again?".
4. Computer players: no change needed (`canCallReshuffle` already uses `reshuffleUsed`).
5. Tests: the 9ah.2 "deal again twice" tests become "second call refused in the same round; allowed again next round". `testbed/deal_again_check.ts` the same.

**Part F (18:26, user: "When messages are sent during AI deal, it stops the deal until messages stop"): PARKED (user 19:13: "leave the deal, if it happens again, I'll let you know"). Haiku: do not build anything for Part F.**
Tried in a browser (2.38.1 build, 390x844, single player vs 3 computers): auto deal with the person dealing, and with a computer dealing (dealer set to a computer, game carried on), while sending a typed message every 0.5 s or tapping catch-phrases every 0.5 s. The deal kept its normal speed in every case (about 7 cards a second, finished in about 8 s). Messages and reactions are not pop-ups and don't touch `anyoneBusy`. Waiting for the user: single player or a network game, and who was sending the messages. Suspects for a network game: the host's `pending` set (9an.5 E-c) or a joining phone's busy report.

### 9ap.6 Built notes
(Haiku: arena results, asks per round before and after, anything that didn't match the plan.)

**Built so far (2026-11-18, Haiku, then checked by Opus 20:04–20:35). Parts A, B, C, D, G, H done; Part E part done. Not committed.**
- `npm run check` passes; `npm test` 571 of 571; `node build.mjs` builds 2.38.2.
- Moves fixture regenerated as `tests/ai/fixtures/moves-2.38.2.json` (463 of 500 moves differ from 2.38.0, from the new ask and Deal again numbers); `regress.test.ts` points at it. The 2.38.0 file is kept.
- Deviations from the plan: (1) a pop-up's 5 s starts at its host stamp or when it is first drawn on this phone, whichever is later (`popupStart` in `game.ts`), so a SLAP! stamped at trick time but drawn after the trick animation still gets its full 5 s; (2) Fast forward / Skip run pop-ups at half time (`quickMode`); (3) the lead notice is 5 s like the rest.
- Opus review: `chooseTakeAsk` gets one chance roll per lead (`decide.ts` either asks or plays a card), and the reshuffle phase gets one call-or-keep decision, so the chances work as planned. Unused `w` removed from `chooseVote`.
- `testbed/netgame_check.py` 97 of 97 (was 88). Fixes were in the check, not the game: (1) the own-seat check looked for `.table-seat.me`, which the table stopped using before 2.38.1; it now looks for `.table-seat.me-pill` and waits up to 5 s; (2) SLAP! pop-ups are counted once each on their first draw (the `.popup` element without `seen`, `POPUP_WATCH_JS` → `window.__slapFirst`). Counting by text merged two identical SLAP!s in a row. `bot.js` no longer counts pop-ups; it just waits for them to close.
- `popups_check.py` timer, tap and bar steps pass. `netvotes_check.py` new check "the vote alert closes on Amy and Cat within 0.5 s" passes (34 ms apart). Both checks' later steps (take, sheet under, ff stop, tie; "Ask to take someone's cards") fail the same way on the unchanged 2.38.1 build in this environment, so they predate this work.
- **Arena, Hard vs Normal, 4 players (place 1 = first out, lower is better):** 2.38.1, 600 games: Hard 2.394, Normal 2.606, gap 0.212. 2.38.2, 600 games: Hard 2.422, Normal 2.578, gap 0.156. 2.38.2, 2000 games (`--seed 3000001`): Hard 2.433, Normal 2.567, **gap 0.134**, 0 refused, 0 crashed. Below the old 0.15 bar. Likely cause: Part C (Hard asks later and less often, and asking was one of Hard's edges); not proved.
- **User decision 20:35: accept the smaller gap and lower the bar (option C).** See 9ap.8.

**9ap.8 results (Haiku, 2026-11-18, build 2.38.2):**
- Step 1, bar lowered: `hardBeatsNormalBy0_10` in `testbed/ai_arena.ts` (was `…0_15`, bar 0.15 → 0.10). `CODE.md` 9m.4 pass bars updated.
- Step 2, full `npx tsx testbed/ai_arena.ts --bars` (2000 games per slice): **all 9 bars pass.** No refused moves; 0 crashes; 6400 of 6400 games finished; Normal beats random by 1.416 (bar 0.3); Normal beats Easy by 0.534 (bar 0.15); Easy p95 0.05 ms, Normal p95 0.06 ms (bar 20 ms); **Hard beats Normal by 0.134 (bar 0.10)**; Hard p95 5.89 ms (bar 150 ms).
- Step 3, asks per computer round (`asksPerComputerRound`, new counter in `tests/ai/botgame.ts`, 600 games of 4 players, seed 5000001, all rounds including Ultimate):

| Level | 2.38.1 | 2.38.2 |
|---|---|---|
| Easy | 0.345 | 0.181 |
| Normal | 0.332 (in normal/hard run) / 0.277 (easy/normal run) | 0.251 / 0.187 |
| Hard | 0.528 | 0.277 |

  All runs: 600 of 600 finished, 0 refused, 0 crashed. Aim ("well under 1 per round") met on both builds.
- **Caveat on the Hard gap:** a second 600-game run with seed 5000001 (2.38.2, normal and hard) gave Hard 2.464 vs Normal 2.536, a gap of 0.072. The 2000-game bars run gave 0.134. Gaps this size move by several hundredths between seeds and sample sizes, so the 0.10 bar is close to the noise. Recommend a larger run (e.g. 4000+ games over several seeds) before deciding whether Hard is strong enough.
- Step 4: `testbed/deal_again_check.ts` header now says "once per round".
- Step 5: `takePrompts` (`src/ui/between.ts`) is answer-required: play waits on pending take requests (`session.ts`), so it can't stay open during play. It was rebuilt on every redraw with the entrance animation, so it now uses `sheetSeen('take-prompt', …)` and gets `seen` after its first draw. `npm run check` clean.
- Step 6, browser checks on the final 2.38.2 build (`node build.mjs`): `lasttrick_check` 21/21, `sound_check` 44/44, `landscape_check` 24/24, `lasttwo_check` 16/16, `react_check` 32/32, `netgame_check` 97/97. `popups_check` 10 pass, 4 fail (take, sheet_under, ff_stop, tie: "not seen in this game"). The same steps never run on the unchanged 2.38.1 build in this environment, so they are not caused by this work. Not fixed (per the plan).
- Step 9: test build published as a new private artifact, `dist/index.html` (2.38.2): https://claude.ai/artifact/RNPL3NfvCVRM1rqjXnVFse (the 2.38.1 link is unchanged). Phone checklist 9ap.7 still to do.
- Step 8: temporary `node_modules` symlink removed.
- Step 7: DEVLOG entry and TODO Phase 4y updated. PROJECT 12u item 1 already matches Part G as built (5 s, no tap), so it is unchanged.

### 9ap.8 Remaining work for Haiku (Opus, 2026-11-18 20:35; build in this order)
1. **Lower the Hard bar to 0.10.** The 2000-game gap is 0.134, and its run-to-run noise is about ±0.03, so 0.10 passes reliably while still meaning "Hard is clearly better than Normal". Change:
   - `testbed/ai_arena.ts`: rename `hardBeatsNormalBy0_15` to `hardBeatsNormalBy0_10` and make it pass at `vsNormal >= 0.10`.
   - `CODE.md` 9m.4 pass bars (the line starting "**Pass bars**"): "Slice D: Hard beats Normal by at least 0.15" → "by at least 0.10 (lowered from 0.15 in 2.38.2, 9ap.8: Hard asks for cards less often)".
   - 9ap Part C item 8 stays as written; note here in 9ap.6 that the bar was lowered.
2. **Run the full bars:** `npx tsx testbed/ai_arena.ts --bars` (takes about 25 min, so run it in the background with a long timeout, and run nothing else heavy at the same time). All 9 bars must pass. Put the numbers in 9ap.6. If Hard beats Normal by less than 0.10, stop and tell the user; don't tune.
3. **Asks per round (Part C item 8):** not logged yet. Add a count of `requestTake` actions by level to the arena report (`ai_arena.ts`, next to refused moves), run 600 games of 4 players on `normal,hard` and `easy,normal` on this build and on 2.38.1 (unchanged copy: `git archive HEAD | tar -x -C /tmp/base`, then symlink `node_modules`), and put asks per round per computer (before and after) in 9ap.6.
4. `testbed/deal_again_check.ts` header comment: "once per deal" → "once per round".
5. Part A item 4: check `between.ts` `takePrompts` (and any other `overlay` built while `playing`) for `seen`; list in 9ap.6; fix only if it can stay open while cards are played.
6. Browser checks on the 2.38.2 build (`node build.mjs` first): `lasttrick_check.py`, `sound_check.py`, `landscape_check.py`, `lasttwo_check.py`, `react_check.py`, `popups_check.py`, `netgame_check.py`. Record pass counts in 9ap.6. A failure that also fails on 2.38.1 is not this work's: list it, don't fix it.
7. MD files (CLAUDE.md rule): DEVLOG entry for 2.38.2, TODO.md phase entry, PROJECT.md 12u item 1 if it doesn't match Part G as built, this 9ap.6.
8. Remove the temporary `node_modules` symlink in the repo (it points at `/opt/npm-tools/node_modules`) once all checks are done.
9. Publish `dist/index.html` (2.38.2) as a private test build and give the user the link and 9ap.7. **Do not commit or push until the user says "push".**

### 9ap.7 Phone checklist (2.38.2)
1. Go out, tap the eye and leave the "Watch whose hand?" sheet open while others play: it doesn't flash.
2. Watch someone: their cards are sorted like your own hand (by suit, low to high) and spread in the same fan.
3. Over a few rounds, computers don't ask for cards after one slap, don't ask in the first few tricks, and never ask a second player straight after a refusal.
4. Over a few deals, a computer sometimes calls "Deal again?" and sometimes votes yes.
5. Pop-ups with no choice (SLAP!, came 1st, vote result…) show a 5-second bar, can't be tapped away, and close at the same moment on every phone; play carries on after.
6. After one "Deal again?" vote (yes or no), the button doesn't come back until the next round.
