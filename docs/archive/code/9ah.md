## 9ah. Last trick before the results, Deal again per deal, "Ultimate Badboy" (PLAN, user 2026-11-15 23:11 / 23:12; spec `PROJECT.md` 12t and 2a; written for Haiku; target **2.34.6**; build **after 9ag**; BUILT 2026-11-16, test build, not pushed)

**Built notes (2026-11-16):** last trick: `absorb()` treats `roundEnded` with a trick on the felt as final (`TrickAnim.final`); `waitsForTap` / `tapFinalTrick`; the table is the button (`.final-trick`, "Tap to see the results"); bot.js taps it. Deal again: `afterDealStep` always opens the window, `reshuffleUsed` now means "voted on this deal"; loop check `testbed/deal_again_check.ts` (300 rounds, average 1.00, most 1). Badboy: `badboyCheck` in `game.ts` (per deal per player, module Set), `sfx` `badboy`, `hasFourAces` in `cards.ts`; browser check `testbed/lasttrick_check.py` 20 of 20. Also 2026-11-15 23:54: "PATHETIC!!!" pop-up on forfeit (`pathetic` popup kind, every phone) and the catch-phrase edits in `src/content/catch-phrases.md`.

### 9ah.0 Read first
- Spec: `PROJECT.md` 12t and section 2a. Three parts: **D** last trick, **E** deal again, **F** Ultimate Badboy. Build in that order; each is testable alone.
- Version: `package.json` → **2.34.6** (or 2.34.5 if 9ag and 9ah are built and pushed together; say which).
- Building and browser checks here: see 9ag.0 (esbuild from `/opt/npm-tools`, Playwright with `/usr/bin/google-chrome`).
- **Rules (`src/rules/`) are not changed by D or F.** E changes `src/session/session.ts` only.

### 9ah.1 Part D: the last trick of a round is shown until tapped
**Cause (checked 2026-11-15):** `src/rules/play.ts` `resolveFinalTwo` ends the round with `endRound(...)` and no `trickResolved` event (so do `forfeit` and the "both went out" branch). `src/ui/game.ts` `absorb()` builds `finished` (and starts `trickAnim`) only on `trickResolved`, so nothing is drawn: the next draw is the results stage, and `g.lastTrick` keeps the trick before.
**Fix (UI only, `src/ui/game.ts`):**
1. In `absorb()`'s event loop: on `roundEnded`, if `trickLog.length > 0`, treat it as a finished trick: `lastTrick = { plays: trickLog, slap, nextLeader: null }`, `finished = { plays: trickLog, slapped: slap?.slapped ?? null }`, then clear `trickLog`. (When the round ended through `resolveTrick`, `trickResolved` already came first and `trickLog` is empty, so nothing doubles.)
2. Mark the animation final: `TrickAnim` gets `final: boolean`, true when `events` holds a `roundEnded` (both paths above).
3. `driveTrickAnim()`: for a final trick in `step === 'hold'`, **don't** start the hold timer. The step stays `hold` until the player taps. Exception: `fastForwardOn() || skipping() || instantSkipping()` → use the normal `TRICK_HOLD_MS` (no wait).
4. `trickFinishStage()`: when `a.final && a.step === 'hold'`, add a line on the felt ("Tap to see the results", class `hint center`, inside the table, not over the trick cards) and make the whole table slot one button (`role="button"`, `aria-label="See the results"`, `onclick`: set `a.step = 'fly'` (or `'wait'` if its SLAP! pop-up is still up) and `update({})`). Keep the hand drawn as it is.
5. Pop-ups: the round-over (`lastTwo`) and any `slap` pop-up are already held back while `trickAnim` is up (`popupFor`, line ~1426 `trickAnim && trickAnim.step !== 'wait'`). Check that the SLAP! pop-up of a round-ending slap still shows **before** the tap (its step is `wait`), and the round-over pop-up shows **after** the cards move.
6. Network games: every phone runs its own `absorb()`, so each phone taps its own; nothing is sent. The host's Next round button is on the results stage, so the host taps first; that's fine.
7. Pass-and-play: the trick shows on whatever screen is up (table or hand), one tap.
**Test bot (`testbed/bot.js`):** add a step: if "Tap to see the results" is on screen, click it (before the other checks). Otherwise `playthrough.py` and `solo_check.py` stall at every round end.
**Checks:** in `testbed/tablet_check.py` (9ag) or a new `testbed/lasttrick_check.py`: play single player to a round end (Fast), at the round end assert the trick cards (`.round-table .trick-play`) are drawn and "Tap to see the results" shows; advance the fake clock 10 s: still there; click: the round-over pop-up shows, then results. Repeat with 2 players (final two from the first trick). Screenshot each.

### 9ah.2 Part E: deal again once per deal, as many deals as wanted
**Now:** `reshuffleUsed` is set by `callVote` and reset only by `startNextRound`; `afterDealStep` skips the reshuffle window when `reshuffleUsed` (the round starts by itself after a redeal); the button then says "Used".
**Change (`src/session/session.ts`):**
- `afterDealStep`: always `return { ...s2, phase: 'reshuffle', reshuffleUsed: false }` (delete the skip). The field now means "a vote was held on this deal"; keep the name (saved games). Update its comment in `src/session/types.ts`.
- `callVote` (reshuffle): unchanged (`fail` if `reshuffleUsed`, so one vote per deal).
- Vote result: passed → redeal as now (back to `dealing`; when the deal completes, `afterDealStep` opens the window again). Failed → `afterReshuffleWindow` as now (the round starts with that deal).
- The top-of-file comment and the "After a reshuffle the vote is used up" comment: update.
**UI:** no logic change (`canCallReshuffle` already reads `!s.reshuffleUsed`). After a redeal the S1 screen (`roundstart.ts` `reshuffleStage`) and the network `beforeRound` (`netscreens.ts`) show again with "Deal again?". Pass-and-play: "Look at cards" again before Start, as after the first deal.
**Computer players (`src/ai/moves.ts` `chooseCallVote`):** no change needed (gated by `canCallReshuffle`). But check it can't loop: run 300 four-player all-computer rounds (`tests/ai/botgame.ts` or `testbed/ai_arena.ts`) and report the average and the most deals per round. **Bar:** average under 1.5 deals per round, most under 8. If not, stop and write "🔁 Switch to Opus" (don't invent a limit).
**Quick rules (`src/content/quick-rules.md`):** line 32 "(once per round)" → "(once per deal: if it passes, you can ask again after the new deal)"; line 62 "(reshuffle, once per round)" → "(reshuffle, once per deal)".
**Tests:** `tests/session/`: (1) pass a reshuffle vote, deal: phase is `reshuffle`, `canCallReshuffle` true; pass again: dealt a third time; (2) a failed vote starts the round (phase leaves `reshuffle`); (3) a second `callVote` on the same deal fails "Only one reshuffle vote per round" (change the message to "…per deal" and update any test that matches the old text); (4) 2-player (asker + agree) works the same; (5) round 2 and later behave the same. The trivia "most reshuffle votes" still counts every call.

### 9ah.3 Part F: "You are the Ultimate Badboy!!" (private, four aces)
**No session or network change.** Each phone works it out from its own player's hand (`playerView(s, me).myHand`), so nothing is logged or sent and other players can't learn it.
1. Helper `hasFourAces(hand: readonly Card[]): boolean` in `src/ui/cards.ts` (four standard cards of rank 14). Unit test.
2. **When to check** (`src/ui/game.ts`, in `absorb()` after the new session is taken in, or in the draw for the hand screen):
   - after a deal completes (event `dealComplete` in this batch), for the player whose hand this phone shows (`ownSeat(g)`; on one phone, the player when their private hand screen is first shown for this deal: `stage === 'hand'` / the "Look at cards" hand-off reaching them);
   - after the hidden swap (event `swapped` / the swap reveal for that player, `roundstart.ts` `swapReveal`) if the new hand has four aces and the dealt hand did not.
   - **Once per deal per player:** key `${round}:${dealIndex}:${player}`, where `dealIndex` counts `dealComplete` events this round (from `s.log`). Keep the keys in a module `Set` (not saved; after a reload it may show again, which is fine).
   - Never for computer players, never on the shared table screen in pass-and-play.
3. **Pop-up:** new `Popup` kind `badboy` (`src/ui/store.ts`), drawn like the SLAP! pop-up (`.popup.slap` style: big comic word with the same burst; the text "You are the Ultimate Badboy!!" on two lines on a phone, "Ultimate Badboy!!" as the big word and "You are the" small above it). Stays `SLAP_MS` (4 s) with the countdown bar, closes on a tap too. Not on other phones, no reactions from computer players.
4. **Sound:** new `Sfx` `'badboy'` in `src/audio/sfx.ts`: an epic fanfare, about 2 s: a low `kick` hit, a rising three-note `brass` chord (e.g. A3-E4-A4 then C#5), and a `bell`/`reverb` tail; `BIG` set, `DUR` 2.0. Play it when the pop-up opens. It follows the effects on/off and volume setting like every effect. Add it to `testbed/sound_check.py` if that lists every effect.
5. **Checks:** `tests/ui/` test for `hasFourAces`; a browser check (fake a deal: start single player with a seeded game, or set `pubby.currentGame` in localStorage to a session where the person holds four aces at `reshuffle`, then reload and "Carry on") that the pop-up shows once, not again on the next draw, and is not shown for a computer seat. Screenshot it.

### 9ah.4 Checks and version
- Version as in 9ah.0. `node --test` (all), both `tsc` configs (9ag.5), `node build.mjs`, the browser checks above, `solo_check.py`, `playthrough.py` (with the bot.js step from D), `run_checks.py` where they can run.
- Test build link + the checklist below. Push only on "push".

### 9ah.5 Phone checklist (2.34.6)
1. **Last trick:** play to the end of a round (vs computer, 4 players, and a 2-player game). The last trick stays on the table with "Tap to see the results". Wait: it stays. Tap: the cards slide away, then the round-over pop-up and results. If the round ends on a slap, SLAP! shows first.
2. With only computer players left, Fast forward and Skip don't stop at the last trick.
3. **Deal again:** after the deal, vote "Deal again?" and pass it: after the new deal you're back on the screen with Look at cards / Deal again? / Start, and Deal again? works again. A failed vote starts the round. Try it in round 2 and 3 too, and on two phones.
4. **Badboy:** hard to get by chance (about 1 in 400 hands with 4 players); use the test link's "four aces" test game (the build guide's check sets one up) to see it: the pop-up and the fanfare on your screen only; the other phone shows nothing.
