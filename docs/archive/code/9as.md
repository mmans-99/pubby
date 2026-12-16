## 9as. Out-of-round buttons during the trick animation, icon-only buttons, smarter take-cards asks (PLAN, Opus, user 2026-11-22 08:45; target 3.2.2; written for Haiku; APPROVED 09:19)

**User report (screenshot, 3.2.1, single player, out in 1st, watching the computers):** while a trick's cards fly to the waste pile, Watch, Stats and their open sheets (and Fast forward / Skip) vanish, then come back, so nothing can be looked at. The Watch and Stats words don't fit their circles. Computer players seem to ask for cards just because someone slapped them, not because the cards would help.

### 9as.1 Part A: keep the out-of-round controls during the trick animation (bug)

**Cause:** `gameScreen` swaps to `trickFinishStage` while `trickAnim` is set. That stage draws only the table, an empty `handBlock`, the take sheet and `anim-block`; it has no action row (Watch, Stats), no `watchSheet` / `statsSheet` / `watchAskCard` / `watchPill`, no `watchingBlock` and no `handFastItems`. Every trick end (about 2 s) they vanish.

1. Move the out-of-round pieces into one helper in `game.ts`, e.g. `outOfRoundParts(g, s, v, lay)` returning `{ hand, action, extra }`: `handFastItems` (Fast forward / Skip), `watchingBlock`, the action row with `watchEyeButton` + `statsButton`, and the sheets `watchSheet`, `statsSheet`, `watchAskCard`, `watchPill`. `playHandStage` and `netGameBody` use it when the hand is empty, as now.
2. `trickFinishStage` uses the same helper when `playerView(s, who).myHand.length === 0`. The final-trick "Tap to see the results" keeps working (table still the button).
3. `anim-block`: leave it out when my hand is empty (nothing of mine can be played, so nothing to protect), as it already is for computers-only. If it stays for other cases, it must sit under the action row and sheets (z-index), never over them.
4. Sheet state must not reset: `sheetSeen('watch' | 'stats' | ...)` is tracked on every draw, so the sheet must be drawn (open) in this stage too, or it replays its slide-up. No flash, no slide-up replay, the Stats tab stays the same.
5. Same in multiplayer (online and Nearby): the watcher's phone keeps the buttons during other players' trick animations.

### 9as.2 Part B: icon-only Watch and Stats buttons

1. Remove the `watch-word` spans from `watchEyeButton` (`watch.ts`) and `statsButton` (`stats.ts`); keep the `aria-label`s ("Watch a hand", "Stats").
2. Both buttons the same: same size as the ☰ and 😂 circles' row, icon centred, gold ring on both (`.stats-btn` gets the `.watch-btn` look), `.on` = cream fill. Delete the `.watch-word` CSS.
3. Check with `tablet_check.py` / screenshots at 360x640 and 390x844 that the action row fits with "Wait for Ravi" on the right and nothing is cut off.

### 9as.3 Part C: computer players ask for cards only when they expect them to help (no cheating)

**How it works now (`chooseTakeAsk`, `moves.ts`):** a gate (leader, between tricks, trick 6+, 3+ pick-ups this round, slapped twice by anyone or 2x the average hand with 8+ cards, gaps between asks, a chance roll), then the target with the highest score `2 x slaps they gave me + 1.5 x their known missing suits + small-hand bonus`. It never asks whether their cards would make its own hand better, so a player who slapped it once, or who has a known missing suit, can be picked even when taking is bad.

**New rule (Normal and Hard; Easy keeps the old rule so it still plays like a beginner):**
1. Keep the gate as it is (stuck, gaps, once/twice a round, chance roll), so asks stay as rare as now or rarer.
2. For each player it may ask, imagine their hand **fairly** with `sampleDeals(m, seen, n, rng)`: only cards not yet seen, only what a person in that seat knows (card counts, cards played, missing suits shown by slaps, swap cards it gave). Never the real hidden cards (`seen.ts` fair-play rule).
3. **Normal (cheap, n = 20):** gain = average over samples of `handDanger(myHand) - handDanger(myHand + theirHand)` adjusted for size: a bigger hand counts against it (`+0.15` per extra card, `TAKE_TUNING.sizeCost`). Gaining missing-suit cover of a suit I keep getting slapped in, or jokers, counts for it (both already in `handDanger`).
4. **Hard (n = 40, `HARD_SAMPLES`):** compare two rollouts per sample with the existing `imagine` / `scoreRound` code: (a) I lead from my own hand, (b) their cards join my hand, they go out with the next place, I lead. Gain = average score (b) - (a). This counts what really matters: my chance of coming last.
5. Ask only the best player, and only if gain > `TAKE_TUNING.minGain` (Normal 0.3, Hard 0.05 of a place). Otherwise play a card. The "who keeps slapping me" score is only a tie-break among equal gains.
6. Taunts: when it asks, the line can say why ("I need your hearts", without naming real cards it can't know: suit only from its own hand need, e.g. the suit it is short of).
7. Tuning in one place, `TAKE_TUNING` in `moves.ts`.
8. From 3.3.0 on, steps 2 to 4 use the weighted deals of 9at (`weightedDeals`) instead of plain `sampleDeals`; build 3.2.2 with `sampleDeals` and a `deals` parameter so the switch is one line.

**Checks:**
- Unit tests (`tests/ai/take.test.ts`): never reads hidden hands (same fairness test as the other choosers: two sessions that differ only in hidden cards give the same choice for the same seed); no ask when every sample makes the hand worse; an ask when a sample set clearly helps (e.g. holding 9 hearts high, slapped in hearts, target known short of hearts is not chosen, target likely holding low hearts is).
- Arena (`npm run arena`, 500 games): new Hard vs old Hard and new Normal vs old Normal: the new one comes last less often (or the same, with fewer asks). Report asks per round before and after, and the time per decision (Hard ask under 50 ms on a phone-class run).
- `playthrough.py` and `online_check.py` still pass.

### 9as.4 Version and docs
3.2.2. `PROJECT.md` section 11 (computer players): the asking line says it asks when it expects the cards to help, judged only from what it has seen. Test build before push; push only on "push".

### 9as.5 Phone checklist
1. Single player, go out first, tap Watch and pick a computer: the sheet stays up while tricks fly to the waste pile; the watched hand stays visible.
2. Open Stats, switch to Points, let several tricks end: the sheet stays open on Points, no flash or slide-up.
3. Fast forward and Skip stay on screen through trick ends.
4. Watch and Stats are plain icons in gold rings, same size, nothing cut off (portrait and landscape).
5. Play a few full games on Normal and Hard: computers ask for cards less blindly; when they ask, it is usually a player with few cards or the suits they lack, not just whoever slapped them last.
6. Online with two phones: the watcher keeps the buttons during the other players' trick ends.

**9as built notes (3.2.2, Haiku, 2026-11-22):** Part A: `outOfRoundParts` (`game.ts`) builds the Fast forward / Skip items, the Watch and Stats buttons, the watched hand and the four sheets; `playHandStage` and `trickFinishStage` both use it, and `trickFinishStage` drops the animation block when my hand is empty. Part B: `watch-word` removed; `.watch-btn` and `.stats-btn` share one 42 px gold-ring style. Part C: `askForHelp` in `moves.ts` (Normal: `normalTakeGain`, `TAKE_TUNING`; Hard: `hardTakeGain`, two rollouts per deal via `imagine` / `scoreRound`, now exported from `search.ts`); Easy keeps the old score. Arena (2000 games each, 4 seats, `--levels normal,old-normal` and `hard,old-hard`, frozen old AI in `testbed/ai_old/`): Normal 2.495 vs old 2.505 with asks 0.003 vs 0.258 per computer round; Hard 2.499 vs old 2.501 with asks 0.197 vs 0.294. Full `--bars` all pass (0 refused, 6400 of 6400 finished). **Concern for Opus:** Normal now asks almost never (sizeCost 0.15 per card and the 0.3 bar), and Hard's rollouts count a player leaving the rollouts as a gain, so Hard can ask a player holding a high card when that player is one of two or three left. Both are as the plan says; the arena does not show harm. Browser checks: `testbed/outofround_check.py` (new): Stats stays through trick ends, icon-only buttons, sheet stays open.
