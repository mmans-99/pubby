## 9be. Lock breaker: a trapped computer asks for cards (PLAN, Opus, user 2026-12-02 00:30 "Yes"; spec `PROJECT.md` 12ag; written for Haiku; target **3.8.1**; APPROVED)

**Why (recording `testbed/recordings/2026-12-01.json`, game 0: 3.8.0, Online, host's phone, so every hand is in it; P3 is the computer, Hard, Like people):** in round 6 (logs 1039 to 1083) the players still in were P3, P5 and P2, in that order. P5 had no hearts, P2 had no clubs or diamonds, and every other diamond had been played. From log 1043, every card P3 held was certain to be slapped. It had no joker, and nobody sat between it and P5. P3 led hearts-7 into P5 five times and was slapped every time. It did lead the two spades it was slapped with (logs 1059, 1067); those were safe. The way out it never took was take-cards: at log 1043, taking P5's 10 cards (clubs, spades, two jokers) takes P5 out (P5 came 3rd anyway), which ends the trap. It did not ask because Like people only asks with 6 cards or fewer (`askMaxCards`), it had 7, and each slap made the hand bigger. There is also a chance roll, and `askForHelp`'s gain test (more cards means more danger) would likely say no anyway.

### 9be.A Lock test (`src/ai/eval.ts`, new `lockedLead`)
1. `lockedLead(m, seen): PlayerId | null`. I am about to lead, between tricks; 3 or more players hold cards; I hold no joker; and for **every** suit in my hand the next player holding cards after me (clockwise, `m.order`) is known void in it (`pVoid(...) === 1`). Then return that next player (the trapper); otherwise `null`.
2. A suit with no cards left outside my hand counts as void for everyone. Check that `pVoidWith` already gives 1 when the unseen pool has none of the suit and the player has no known card of it. If it does not, add that case. Public information only: played cards, slaps, the elimination rule (9bc.B).
3. Only the next player matters. If they can follow, someone further round may slap, but then the highest card so far (often not mine) is picked up, which is a normal risk and not a lock.

### 9be.B Asking when locked (`src/ai/moves.ts`, `chooseTakeAsk`)
1. At the top of `chooseTakeAsk` (after the between-tricks and my-turn checks, before the stuck test): if `lockedLead` gives a trapper, `takeAllowed(play, me, trapper)` is null, no request of mine is waiting, and the per-round ask limit is not used up (Hard 2, Normal 1), ask the trapper. Skip the stuck test, `askMaxCards`, `askLateBy`, the trick gate, the chance roll and `askForHelp`.
2. Levels: Normal and Hard, both styles (Classic and Like people). Easy is unchanged.
3. If the trapper refuses, the computer plays on as now. It does not ask anyone else in the same lock, because taking someone else's cards does not remove the trapper.
4. It counts as an ask (`m.asks`, `lastAskTrick`), so the normal gaps still apply to later non-lock asks.
5. Reaction: when the ask is accepted, use the normal `cardsTaken` line.

### 9be.C Tests (`tests/ai/lock.test.ts`, new)
1. Recording position: `positionFromRecording(rec, 1043, 'P3', { level: 'hard', style: 'people' })` on `testbed/recordings/2026-12-01.json`. `lockedLead` returns `P5`, and `chooseTakeAsk` (any rng) returns `{ type: 'requestTake', by: 'P3', target: 'P5' }`. Do the same for Normal Classic and Hard Classic. Note: `positionFromRecording` uses `gameStarted.players` as the order. For this game set the order from the `seatsShuffled` event (P1 P2 P3 P4 P5), or add an `order` option. If `positionFromRecording` is changed, check that the 2026-11-28 tests still pass.
2. Not locked: the same position with a joker added to P3's hand gives `null`.
3. Not locked: a hand with one suit the next player can follow gives `null`.
4. Elimination counts: a suit whose other cards have all been played counts as void.
5. Fair play: a test that `lockedLead` reads only `seen` and memory (no hidden hands), in the style of the existing fair-play tests.
6. Arena (9bh.D), one run, report only: `testbed/ai_arena.ts --games 600 --players 5 --levels hard,base-hard --rotate`. Note asks per round before and after.

### 9be.D Version, docs, test build
Version **3.8.1**. The five MD files. A single-player test build. Phone checklist:
1. In single player, get a computer trapped (hard to arrange by hand). Mainly watch that computers sometimes ask for cards when they keep getting slapped by the next player.
2. Take-cards pop-ups from computers show on every phone as before.

**Built (Haiku, 2026-12-02, 3.8.1; not committed or pushed):**
- `src/ai/eval.ts`: `lockedLead(m, seen)` (9be.A) and `certainlyVoid(m, seen, p, suit)`. `certainlyVoid` is `pVoid === 1` plus one case `pVoidWith` misses: when no hidden card is left (its `total === 0` returns 0). `pVoidWith` itself is unchanged, so other decisions do not move. `lockedLead` also checks between tricks and my turn itself.
- `src/ai/moves.ts` `chooseTakeAsk` (9be.B): the lock branch runs after the ask limit, the pending-request check and the holder check, and before the trick gate. It skips the stuck test, the gap, the chance roll and `askForHelp`. Normal and Hard only. Decision: no second lock ask in the same between-tricks window (`m.lastAskTrick === m.trickCount`), so a refused ask is not repeated at once. A later trick can ask again, within the per-round limit (Normal 1, Hard 2).
- `tests/ai/recorded.ts`: `positionFromRecording` takes an optional `order` (9be.C.1). The 1 Dec game has random seats drawn once at the start, so the order is P1..P5 from `seatsShuffled`, not the lobby order. Without `order` the old lobby order is used, so the 2026-11-28 tests do not change.
- `tests/ai/lock.test.ts` (new, 13 tests): recording log 1043 (P3 asks P5, Normal and Hard, classic and people); lock true and false cases; elimination; fair play; Easy unchanged; the same-window guard; the per-round limit.
- `tests/ai/takeask.test.ts`: "Normal does not ask when every known card would only hurt my hand (9as.3)" now expects an ask of p2. In that position p2 holds only a club, so every heart is slapped: a real lock, which 9be asks for before `askForHelp`. Renamed to say so.
- Arena (9be.C.6): see DEVLOG 2026-12-02 (Haiku, 9be). Baseline is `base-hard` = the frozen 3.7.1 brain (`testbed/ai_base371`), as the plan's command says, not 3.8.0.
- Checks: `npm run check` clean; `npm test` 839 of 839 (fast set). `npm run test:all` before asking to push.
