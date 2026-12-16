## 9bc. Missing suits worked out by elimination; the last two forfeited only when proven lost (PLAN, Opus, user 2026-11-28 00:42, answers 00:50; spec `PROJECT.md` 12ae; written for Haiku; target **3.7.2**, before 9bd; APPROVED 00:57)

**Why (recording `testbed/recordings/2026-11-28.json`, game 0: 3.7.1, online, host's phone, so every hand is in it; P2 is the computer; log indexes below are positions in `games[0].log`):**
- **Missing suit by elimination.** The computer ignores `missingSuitDeclared` completely (`src/ai/memory.ts`), so it only learns a missing suit from a slap. It led into a suit it could have worked out 5 times. It picked up the trick itself 4 times, and 3 of those times it held a suit nobody was known to be out of:
  - log 168 (round 2): P5 had announced a missing suit and then shown spades, diamonds and hearts, so clubs. P2 led clubs 10 and picked up 4. It held all the other suits.
  - log 2650 (round 17): P4 had shown spades, clubs and hearts. P2 led diamonds 8 while holding a safe clubs 3, and picked up 3.
  - log 2942 (round 19): P3 had shown clubs, diamonds and hearts. P2 led spades 10 into P3, who plays straight after it, and picked up 2. It held clubs and hearts.
- **Forfeit in the last two.** `lockedLastTwo` treats "the other player is known to be out of every suit I hold" as lost. That is wrong in two ways:
  - log 256 (round 2): P2's one card was the clubs 5, the last club in the game, and P3 held no clubs. ~~Leading it meant P3 had to slap it, and a slapped last card wins.~~ **Corrected 07:00 (Opus, 9bc.H): wrong. A last card that is slapped is picked up and its player stays in (PROJECT.md Decided list; `tests/rules/play.test.ts`). The exact search shows this round was lost, so the forfeit was right.**
  - log 1432 (round 9): P2 forfeited with 11 cards against P1's 4. Each slap hands the slapped player the slapper's card, which is a suit the other player holds, so it could have led that card back. The round wasn't truly lost. **Corrected 07:00 (9bc.H): the exact search shows it was lost too.**
- Also seen: log 1396 (round 9). P2 led diamonds 10 into P5, who had slapped on diamonds the trick before, while holding clubs. Rule 12r should stop that, and the code does not show why it happened. To be investigated in 9bc.D.

No game rule changes. Easy unchanged. Classic and Like people both get B and C (they are mistakes, not a style).

### 9bc.A The recording in the repo, and positions from it
1. `testbed/recordings/2026-11-28.json` (already added by Opus: game 0 only, anonymous P1 to P5).
2. New pure `handsAt(rec, gameIndex, logIndex)` in `src/session/recording_replay.ts`. It returns the hands, the waste pile and the current trick's plays just before `log[logIndex]`. It replays from the round's start snapshot like `replayRecording`. Important: a snapshot with `logAt = k` is the state **before** entry k is applied. A `jokerPlayed` removes one joker from that player (jokers are matched by count, not id).
3. New `tests/ai/recorded.ts`: `positionFromRecording(file, gameIndex, logIndex, seat, { level, style })` builds a `Position` (`tests/ai/position.ts`). It uses `handsAt`, plus the round's log entries from `roundStarted` up to `logIndex` turned into `SessionEvent`s (card id strings to cards with `card()`), with order from `gameStarted.players`. Unit test: rebuilt hands equal every snapshot of game 0 (jokers by count).

### 9bc.B Missing suit by elimination (Normal and Hard, both styles; `src/ai/memory.ts`)
1. Memory gains, all reset on `roundStarted` and `reshuffled`:
   - `declared: Set<PlayerId>`, added on `missingSuitDeclared`.
   - `shownSuits: Record<PlayerId, Set<Suit>>`: the suit of every standard card the player has played this round (lead, follow or slap).
   - `gotSuits: Record<PlayerId, Set<Suit>>`: suits that came into their hand this round. Slap pick-up: the suits in the trick. Waste pile pick-up: the suits in it. `cardsTaken`: the requester gets all four suits. `swapped`: all four.
2. After each `cardPlayed`, slap, take and pick-up: if a declared player has shown 3 different suits, the 4th suit S is missing for them. Add S to `m.voids[p]` unless S is in `gotSuits[p]`. Do it once per player per round (`deduced: Set<PlayerId>`). The existing code that clears a void when they pick up S stays as it is.
   - This holds even if they were missing two suits, because showing 3 suits proves they had 3.
3. Easy: unchanged (learns from slaps only, and still forgets).
4. Everything that reads `m.voids` gets it for free: `knownSlap`, `leadRisk`, `pVoid`, rule 12r, Hard's guard and Like people's `attackLead`. In `attackLead`, the `return undefined` when `!higher` becomes `continue`, so it tries the next suit (small bug found in review).
5. Fair play: only the public declaration and played cards are read, never which suit is missing. Extend `tests/ai/fairplay.test.ts`: swap hidden cards between unseen players with the same public history, and the deduced voids stay the same.
6. Tests from the recording (Normal and Hard, Classic, and Like people with an rng that never fires the attack lead):
   - log 168: P2 does not lead clubs.
   - log 2650: P2 does not lead diamonds.
   - log 2942: P2 does not lead spades.
   - Plus a memory unit test: declared, 3 suits shown → void. Picked up that suit first → no void.
7. `PROJECT.md` 8.x (fair play, "Missing suits") is updated by Opus in this plan.

### 9bc.C Forfeit only when proven lost (Normal and Hard; `src/ai/lasttwo.ts`, `chooseLastTwoForfeit`)
1. New pure `provenLost(seen, m): boolean` in `src/ai/lasttwo.ts`. True only when:
   - it is the last two and between tricks (as now)
   - the other player's hand is known exactly from public facts: `unknownPool(m, seen).length === their card count`. In 2 and 3 player games the hidden decks make the pool bigger, so this is never true there, and that is intended.
   - an exact search says every line loses.
2. **Search**, using the real rules (`legalCards`, `playCard` from `src/rules/play.ts`) on `imagine(state, { [opp]: pool }, wastePileFrom(m), me)`:
   - `lost(state)`:
     - round over → I came last
     - my turn → every legal card leads to `lost`
     - their turn → some legal card leads to `lost`
     - `pendingFinalTwo === me` → **not** lost (a pick-up may still win; err on playing on)
     - `pendingFinalTwo === opp` → not lost
   - Memo key: sorted ids of both hands, turn, trick plays, `finalTwoPickUpUsed`.
   - Node cap `FINAL_TWO_TUNING.nodeCap` = 20,000. If the cap is hit, the result is not proven (false). The same position always gives the same answer (no rng).
3. `chooseLastTwoForfeit` uses `provenLost` instead of `lockedLastTwo`. Keep the chance and the quitter multiplier as they are. `lockedLastTwo` stays exported only if something else uses it (check `cardStakes` and the tests), else remove it.
4. The pick-up-or-forfeit choice (`chooseFinalTwo`) is unchanged.
5. Tests:
   - log 256 (round 2): ~~no forfeit~~ proven lost (corrected in 9bc.H).
   - My hearts A and K vs their spades 2: proven lost.
   - With a joker in either hand: the engine's answer, checked by hand.
   - Node cap hit → false.
   - 3-player game with hidden decks → false.
   - log 1432 (round 9): report in DEVLOG whether it is proven lost. Either answer is fine; it must agree with a brute-force check.
6. Arena (2000 games, 5 seats, Normal and Hard): mid-play forfeits per 100 last twos before and after. Average place must not be worse than 3.7.1 by more than 0.01 (**replaced by 9bc.I: 0.03, with `--rotate`**). A forfeit only ever gives last place, so dropping wrong ones can only help.

### 9bc.D Why log 1396 led into a slap (investigate, then fix or report)
1. With `positionFromRecording` at log 1396, print for Normal and Hard (both styles): each suit's lead risk, the rule card, Hard's search scores, and the final card. P5 slapped on diamonds at log 1393, and P2 held clubs 7, J and Q.
2. If the cause is a plain bug against 12r (for example a void not stored, or a guard skipped), fix it and add the position as a test.
3. If it needs a design choice, write the finding in DEVLOG and stop for Opus. Do not retune weights to hide it.
4. Also record each computer seat's `level` and `style` in recordings from now on (`src/ui/recorder.ts`). These are optional seat fields; the format stays 1, and old files still load. Without them, positions like this can't be pinned to a level.
5. **Anonymous player tag (user 2026-11-28 01:00).** Each person seat in a recording gets `tag`, a fixed anonymous id for that player's profile. The same friend then has the same tag in every game, whoever recorded it, so their style can be studied across games.
   - The tag is 8 hex characters from SHA-256 of the profile's own stored id (make one, a random UUID, if the profile has none). It is never taken from the name. It stays the same across app updates and backup and restore. A new phone or a new profile gives a new tag, and that is fine.
   - Network games: each phone sends only its tag in the lobby join message, next to the seat. Names stay out of recordings as now. Computer seats get no tag. Pass-and-play: each profile on the phone gets its own tag.
   - Seat-view recordings (not the host) carry everyone's tags too.
   - The format stays 1 (new optional field), and old files still load.
   - Test: two games with the same profiles give the same tags. The recording contains no name or profile id, only the hash.
   - Later (not in this build): `testbed/recording_stats.py` groups stats by tag, so Opus can write one style profile per player for Like people.

### 9bc.E Measuring on the recording
New `testbed/recorded_leads.ts`. For every computer lead in a full recording, it rebuilds the position and asks Normal and Hard (Classic and Like people) for their lead. It prints:
- leads into a known void (slap or elimination) while a safe suit was held
- the same, where the leader would take the slap itself
- the elimination-only ones

It also prints mid-play forfeits and whether they were proven lost. Bars on game 0:
- Classic: 0 elimination-only leads with a safe suit held.
- No forfeit that wasn't proven lost.

Numbers before and after go in DEVLOG.

### 9bc.F Version, docs, test build
3.7.2. Five MD files. `npm run check`, `npm test`, `npm run build`, `testbed/flash_check.py`, `testbed/solo_check.py` over http. Test build (single player) before the push; push to `main` only on "push".

### 9bc.G Phone checklist
1. A player announces a missing suit, then plays the other three suits. Normal and Hard computers stop leading that suit when they have another.
2. The last two, a computer on one card the other player can't follow: it plays it and wins (never forfeits).
3. The last two, a computer behind but not stuck: it plays on and doesn't forfeit early. It still forfeits a hopeless one sometimes (for example only hearts against a last spade).

### 9bc.H Opus answers to the build stop (2026-11-28 07:00; for Haiku, build on)
1. **No rules question.** Section 6's "or a slap" means the last card *is* a slap (the player plays their last card off-suit). A last card that is slapped is picked up and the player stays in. The engine is right and the plan was wrong. Remove the open question from `PROJECT.md` (done in the docs) and change the log 256 test: no `todo`, `provenLost` is **true**, and Normal/Hard may forfeit (chance 0.7). Log 1432: add the same test (proven, forfeit allowed). Both recorded forfeits were right. The change to `provenLost` still matters, because the old void lock could forfeit rounds that weren't lost. Keep the synthetic "can still win" test as the guard for that.
2. **Log 1396: fix it.** Hard's search may never switch *to* a lead into a known missing suit. In `hardCard`, change the 12r check to: on a lead, if `leadsIntoKnownSlap(best.id)` and `best.id !== normal`, return `normal`. (Before, it was skipped when `normal` itself was a known-slap lead, which is the Like-people attack lead.) So the attack lead stays the attack card the rule chose, and the search can still swap an attack for a *safe* card. Test: log 1396, Hard + Like people, seeds 1 to 40: no diamonds lead except the attack card the rule chose (`takeLeadTag().kind === 'attack'`). `rivalLeadChoice` already skips known-slap cards.
3. **9bc.D.5 (player tags): build it as written.** It is in the approved plan. Use the profile's stored id, or make a UUID once if the profile has none, plus SHA-256 → 8 hex, and send it in the lobby join message. No further approval needed.
4. Then carry on: 9bc.E measurement, 9bc.C.6 arena, 9bc.F 3.7.2, test build, 9bc.G checklist; then 9bd (3.8.0).

### 9bc.I Hard is worse in the arena: find the cause with short runs (Opus 2026-11-28 10:10, user "That's fine"; for Haiku, build on)

**Where things stand.** 9bc A–E and D.5 are built but **not committed** (a new chat has a fresh copy of the repo). The code is saved as a patch in the claude.ai Project: `claude/pubby-9bc-wip.patch` (made against main `390d9bc`, checked to apply cleanly). The first 2000-game arena (no `--rotate`) gave:

| Level, 2000 games, 5 seats | 3.7.2 code | 3.7.1 (`base-…`) | Forfeits per last two (new / old) |
|---|---|---|---|
| Normal | 2.994 | 3.009 | 0.473 / 0.207 |
| Hard | 3.032 | 2.952 | 0.484 / 0.298 |

Hard is 0.080 worse. Two things were wrong with the check itself:
- **The 0.01 bar (9bc.C.6) is finer than 2000 games can measure.** Chance alone moves an average place by about ±0.02–0.03 at 2000 games. **New bar: not worse than 3.7.1 by more than 0.03** (2000 games, `--rotate`). This replaces the 0.01 in 9bc.C.6.
- **It ran without `--rotate`**, so the new seats were always 1, 3, 5. Hard by seat: new 2.956 / 3.082 / 3.059, old 2.950 / 2.954. Every before/after run from now on uses `--rotate` (9ay.I).

The gap is too big to be only seat luck, so there is probably a real drop on Hard. The likeliest cause is the forfeit: `provenLost` asks "lost if the other player plays perfectly", but the other computer does not always play perfectly, so some forfeited rounds could still have been won. Last-place rate went up on both levels (Normal 0.193 → 0.205, Hard 0.191 → 0.206), which fits that.

**Steps (Haiku).** Hard arena runs take about 3 minutes per 60 games on this 2-core machine, so 600 games is about 30 minutes and 2000 games about 100 minutes.
1. Start: `git checkout main && git pull`, get `claude/pubby-9bc-wip.patch` from the Project (Projects tool, `project_read`), save it outside the repo, then `git apply` it. Make the frozen 3.7.1 brain the arena needs (not in the patch; it is HEAD's `src/ai` with the imports moved): `mkdir -p testbed/ai_base371 && for f in $(git ls-tree --name-only 390d9bc src/ai/ | sed 's#src/ai/##'); do git show 390d9bc:src/ai/$f | sed "s#from '\.\./#from '../../src/#g" > testbed/ai_base371/$f; done`, plus a README saying "Frozen copy of src/ai at 3.7.1 (commit 390d9bc), the before seat for 9bc. Do not edit." Then run `npm run check` and the **full `npm test`** (not run since the last edits). Fix anything red before going on.
2. **Run A (no code change):** `npx tsx testbed/ai_arena.ts --games 600 --players 5 --levels hard,base-hard --rotate`. If Hard is not worse than base-hard by more than 0.05 (the wider margin is for 600 games), skip to step 5.
3. **Run B, the forfeit fix (build it, keep it if it helps):** in `src/ai/lasttwo.ts`, "proven lost" becomes "lost whatever **either** player plays". On the other player's turn use `cards.every(...)` as well (today it is `some`), so a forfeit only happens when no line at all wins. This fits the user's "only truly lost" (2026-11-26) better than "lost against best play". Update the comments (header and the `lost` function) and add a test: a last two where the other player has a winning line but also a losing one is **not** proven lost. Build the position yourself and check by hand (or with the old `some` version) that both lines really exist. The log 256 and 1432 tests must still pass. If either one stops being proven lost, **stop and switch to Opus** with what you saw. Then run 600 games as in step 2. If the gap is now within 0.05, go to step 5.
4. **Run C, only if B did not close the gap:** temporarily put back the old 12r line in `hardCard` (`... && !leadsIntoKnownSlap(seen, m, normal)`), run 600 games, then **undo it**. Whatever the result, **stop and switch to Opus** with the numbers from A, B and C. Do not try other fixes.
5. **Final check:** one run each, both with `--rotate`. Hard: 2000 games, `--levels hard,base-hard`. Normal: 1000 games, `--levels normal,base-normal` (Normal changes only if step 3 was built). The bar is not worse than 3.7.1 by more than 0.03 (Normal at 1000 games: 0.04). Tell the user before you start, because together they take about 2½ hours. If either fails, **stop and switch to Opus**.
6. Then carry on with 9bc.F (version 3.7.2, the five MD files, test build), give the user the 9bc.G phone checklist, and commit and push only after the user has tested and says "push". Then 9bd (3.8.0).

**9bc.E Like people (decided).** Under 9bc.E, Like people still leads into a known missing suit while holding a safe suit at a few recorded positions: Normal 3 (2 of them only known by elimination), Hard 2 (1 by elimination). Classic is 0. These are allowed: the plan's bar is for Classic only, and in Like people some are the deliberate attack lead (9bb.C), which the measurement cannot tell apart. Write the numbers into DEVLOG, with no code change.

**What 9bc.E already showed (for DEVLOG).** At recorded logs 168, 2650 and 2942, 3.7.1 (Normal and Hard, Classic) leads clubs-10, diamonds-8 and spades-10 into suits known by elimination; 3.7.2 leads a safe suit. At 2942 3.7.2 sometimes leads a joker, which 3.7.1 never did. That is allowed, so note it. At log 1396 Hard's search no longer picks the diamonds lead.

### 9bc.J Arena results accepted; build the forfeit fix, then 3.7.2 (Opus 2026-11-28 12:50, user 13:13 chose option 1 "and let haiku code it"; for Haiku, build on)

**What 9bc.I found (for DEVLOG, copy as is).** Hard, 5 seats, `--rotate`, 600 games each, seed 1 unless noted:

| Run | Hard | 3.7.1 Hard (`base-hard`) | Gap | Forfeits per last two (new / old) |
|---|---|---|---|---|
| A: 3.7.2 as built | 3.019 | 2.971 | +0.048 | 0.487 / 0.300 |
| C: old 12r line in `hardCard` | 3.016 | 2.975 | +0.041 | |
| D: old forfeit rule (`lockedLastTwo`) | 3.016 | 2.976 | +0.040 | 0.274 / 0.297 |
| E: missing-suit deduction off | 3.019 | 2.972 | +0.047 | 0.497 / 0.288 |
| F: control, 3.7.1 code on both sides | 2.986 | 3.021 | −0.035 | 0.281 / 0.270 |
| Step 5: 3.7.2, 2000 games | 3.015 | 2.977 | +0.038 (bar 0.03: fail) | 0.489 / 0.297 |

For Classic computers these three are the only 9bc changes to play (the attack-lead change is Like people only). Taking out any one leaves the gap at about 0.04, so no single change causes it. The control shows that identical code can come out 0.035 apart at 600 games, so the gap is close to the arena's noise. **Decision (user 13:13): accept the Hard arena gap.** It does not block 3.7.2, in line with the user's 2026-11-25 rule that slightly worse arena results don't block builds. The 0.03 bar in 9bc.C.6 / 9bc.I step 5 is dropped for 3.7.2. The Normal 1000-game check is not needed.

**Why the forfeit fix anyway.** The new `provenLost` forfeits about 60% more often than 3.7.1's lock (0.49 against 0.30 per last two). Each is lost against best play, but the user reported computers forfeiting the last two too early. "Lost whatever either player plays" fits their "only truly lost" (2026-11-26) and makes forfeits rarer.

**Steps (Haiku).**
1. If this chat is new: set up as in 9bc.I step 1 (clone, `git apply` the Project patch `claude/pubby-9bc-wip.patch`, make `testbed/ai_base371`, symlink `node_modules` to `/opt/npm-tools/node_modules`, never `git add -A`). If this is the chat where 9bc.I ran, the tree at `/home/claude/mmans-99/pubby` already has all of that.
2. **Forfeit fix (9bc.I step 3, as written there).** In `src/ai/lasttwo.ts`, on the other player's turn use `cards.every(...)` instead of `cards.some(...)`, so a forfeit happens only when no line at all wins. Update the header comment and the comment above `lost` ("lost whatever either player plays", not "best play by both"). Add a test in `tests/ai/recorded_elim.test.ts`: a last two where the other player has a line that wins and a line that loses is **not** proven lost. Build that position yourself and check by hand, or with the old `some` version, that both lines exist (old `some` gives true, new `every` gives false). The log 256 and 1432 tests, and the hearts A K against spades 2 test, must still pass. If log 256 or 1432 stops being proven lost, **stop and switch to Opus** with what you saw.
3. `npm run check`, then the full `npm test`. Fix anything red (two failed fix attempts: switch to Opus).

**Status (Haiku 2026-11-29): steps 1–4 built and checked (820 tests pass; arena Hard +0.055, see DEVLOG). Step 5 (version 3.7.2, test build, 9bc.G checklist) in progress.**

**Step 2 amended (Opus 2026-11-29 09:18, after Haiku's stop; for Haiku, build on).** With `every`, logs 256 and 1432 are **not** proven lost, and that is right: it is what "lost whatever either player plays" means.
- Log 256: P2 holds only the clubs 5 against P3's 11 cards (no clubs). P2 loses against best play, but there are lines where P3 plays badly and P2 wins.
- Log 1432: some lines reach a last-two pick-up-or-forfeit choice (`pendingFinalTwo`), which the search counts as not lost.
- Log 256 is the forfeit the user first reported as too early (2026-11-28), so no forfeit there fits the user's report.

So, in place of "must still pass" for these two:
1. Build the `every` change and the comments as in step 2.
2. Add the step 2 test with this position (found by comparing `some` and `every` on sampled last twos: old `some` gives true, new `every` gives false): `twoPlayerEnd(cards('diamonds-13', 'hearts-14'), cards('diamonds-8', 'diamonds-3'))` → `provenLost` is `false`. Name: `'9bc.J a last two where the other player has a winning line and a losing line is not proven lost'`.
3. Change the log 256 / 1432 test in `tests/ai/recorded_elim.test.ts` to: `provenLost` is `false`, and `chooseLastTwoForfeit(..., () => 0)` is `null` (no forfeit). New name: `9bc.J recording log ${logIndex} (round ${round}): not proven lost under "whatever either player plays", no forfeit`. Update the comment above it to say the 9bc.H.1 result (proven lost against best play) still holds, but 9bc.J forfeits only when every line loses.
4. The hearts A K against spades 2 tests (`recorded_elim` and `finaltwo`) must still pass. If they do not, stop and switch to Opus.

4. For DEVLOG only, no bar: run `npx tsx testbed/recorded_leads.ts` (forfeit lines), and one Hard arena run, `--games 600 --players 5 --levels hard,base-hard --rotate` (about 20 to 30 minutes; run it in the background and poll). Write down Hard's forfeits per last two (expected below 0.49) and the average places.
5. 9bc.F: version 3.7.2 in `package.json`, the five MD files (DEVLOG gets the 9bc.I table above, the 9bc.E numbers, and the step 4 numbers), the test build, and the 9bc.G phone checklist for the user. Commit and push only after the user has tested and says "push". Then 9bd (3.8.0).
