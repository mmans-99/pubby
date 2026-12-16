## 9at. Computer players that read the table, adapt, hold grudges and think like people (PLAN, Opus, user 2026-11-22 09:06 to 09:19; APPROVED 09:19 "plan all 4 in full, push"; written for Haiku; builds 3.3.0, 3.4.0, 3.5.0 after 9as 3.2.2)

**User:** learning is not one fixed habit; it is adapting like a person: early on everyone holds every suit, so high cards are safe; a low lead on trick 2 makes you ask "have they run out of high ones?"; someone slapped with a card now holds it, so you may get past them. Answers 09:11: replace the 4k habit counters; always on for Normal and Hard; the readout is a hidden test tool. Also wanted: grudges, smarter asks (9as), human timing.

### 9at.0 What already exists (do not rebuild)
- `memory.ts`: cards played this round, waste pile, `known` cards per player (slapped tricks, waste pick-ups, taken hands, swap), `voids` from slaps, slap counts, pick-ups. Easy forgets some after each trick.
- `eval.ts`: `pVoid` (uniform over unseen cards, so early in a round it is near 0: "early high is safe" is already in), `leadRisk`, `pSlapAfterMe`, `handDanger`.
- `sample.ts` `sampleDeals`: imagined deals from unseen cards, known cards kept, voids respected. `search.ts`: Hard's rollouts (`imagine`, `scoreRound`, `HARD_SAMPLES = 40`).
- `persona.ts` `thinkMs` by kind (forced, easy, hard).

**Missing:** no reading of *why* a card was chosen; Normal treats every unseen card as equally likely anywhere; nothing carries between rounds.

### 9at.1 Shared rules for all three builds
1. **Fair play (CLAUDE rule, `seen.ts`):** everything new reads only public events, my own hand and my own swap. Extend `tests/ai/fairplay.test.ts`: two sessions that differ only in hidden cards (other hands, hidden decks, the missing suit) give the same decision, the same readout text and the same think time, for the same seed, at every level, with reading on.
2. **Pure and seeded:** new code is pure; randomness only through the `rng` passed in, so the same position and seed always give the same answer (the fair-play test depends on it).
3. **Easy is unchanged** in all three builds (no reading, no situation, no grudges in play; it may still taunt by name). Easy's moves must equal 3.2.2's for the same seed: keep `tests/ai/regress.test.ts` but make the golden file cover Easy only (regenerate from 3.2.2 before changing anything: `tests/ai/regress-fixture.ts --level easy`).
4. **Tuning in one place:** `READ_TUNING`, `SITUATION_TUNING`, `GRUDGE_TUNING`, `TIMING_TUNING` exported constants, each with a comment saying what it changes.
5. **Speed budget:** p95 decision time on the arena machine: Hard ≤ 40 ms, Normal ≤ 10 ms (print both before and after in the DEVLOG). If over, lower the sample counts in the tuning, never the fairness.
6. **Arena baseline:** before build 3.3.0, copy the 3.2.2 AI as `testbed/ai_old/` (a frozen copy of `src/ai/`, imported only by `ai_arena.ts`) so `--old-hard` / `--old-normal` seats can play the new ones. Keep it after 3.5.0 for later tuning.

### 9at.2 Build 3.3.0: table reading (Hard first) and the hidden readout

**Step 1, a play history in memory (`memory.ts`).** Add `history: PlayNote[]` to `Memory`, cleared at round start:
`PlayNote = { player, card: StandardCard, trick: number, lead: boolean, position: number /* plays before it in the trick */, topBefore: number /* highest led-suit rank before it, 0 if none */, slapRiskAfter: number /* pSlapAfterMe for that player at that moment, worked out from my memory then */, lastToPlay: boolean }`. Filled on `cardPlayed` for other players only (never my own), standard cards only. `slapRiskAfter` is computed from memory as it was just before the card (call a helper with the player as the viewpoint: same formula as `pSlapAfterMe` but for the players after them). Easy: do not fill.

**Step 2, hints (`src/ai/read.ts`, new).** `hintsFrom(m): Hint[]`, `Hint = { player, suit, above: number /* "probably holds nothing of suit above this rank" */, strength: number /* 0..1 */, trick: number }`. Rules (each a few lines, each with a unit test):
- **Low lead while safe:** a lead of rank r with lead risk under 0.15 at that time (sensible players lead their highest there): hint `above = r`, strength 0.8. Early tricks count as safe automatically because the risk is low.
- **Low card when last to play or slap-safe:** following with rank r when `lastToPlay` or `slapRiskAfter < 0.25` and r is not over the top (sensible players dump their highest there): hint `above = r`, strength 0.6.
- **Ducking under when going over was safe** (same as above but r < topBefore): strength 0.7.
- **High card into danger:** a follow of rank ≥ 12 with `slapRiskAfter > 0.5`: the player is probably trying to empty the suit: hint `shortOf = suit` (a second hint kind: `{ player, suit, short: true, strength 0.5 }`, meaning "probably few cards of this suit").
- A hint ends (dropped) when the player picks up cards of that suit (slap or waste pile: they now hold new ones, already in `known`) or takes another hand (`cardsTaken`, requester), or after a swap they receive.
- Cards in `known` are facts and are never weighed by hints.

**Step 3, weighted deals (`read.ts`).** `weightedDeals(m, seen, trust, n, keep, rng)`: draw `n` deals with `sampleDeals`, weight each: for every hint, count the *unknown* (sampled, not `known`) cards that break it (rank above `above` in that suit; for `short`, sampled cards of the suit beyond 2), and multiply the weight by `f ** breaks`, where `f = 1 - strength * trust[player] * READ_TUNING.sharp` (sharp 0.75, so a strong hint on a trusted player is f ≈ 0.4; never 0, so nothing is ruled out). Then resample `keep` deals by weight (seeded, with replacement). Hard: `n = 120, keep = 40`. Trust is 1 for everyone in this build (step 3.4.0 adds per-person trust).

**Step 4, Hard uses it.** `searchScores` takes deals from `weightedDeals` instead of `sampleDeals` (one call per decision; pass the same deals to every legal card, as now). The take-cards ask (9as Part C) uses the same weighted deals for Hard.

**Step 5, the readout (`src/ui/thinklog.ts`, hidden).** Only with `?learnlog=1` in the address: the ☰ menu gets a "What they think" row that opens a plain sheet. Per computer player (Normal and Hard): for each other player still holding cards, the two strongest beliefs from that computer's weighted deals, in words: "Amy: probably no high clubs (72%)", "Ben: probably out of hearts (90%)" (out-of-suit = share of weighted deals with no card of the suit; "no high" = share with none above 10). Later builds add trust, situation and grudges to the same sheet. The sheet updates on every redraw; it is never shown without the flag; screenshots in `voice_shots.py` style are not needed.

**Step 6, tests and bars (3.3.0).** Unit tests in `tests/ai/read.test.ts`: each hint rule fires and does not fire; a low lead on trick 2 lowers the share of weighted deals where that player holds a high card of the suit (at least 30% lower than unweighted); `known` cards never move; a slap still makes the void certain; weights never 0. Fair-play test with reading on. Arena (2000 games, 4 players, seeds 1 and 2): new Hard vs `--old-hard`: new average place better by **≥ 0.03**; vs people seats (`--people-style careful|reckless|mixed`): not worse than old by more than 0.01 in any style; 0 refused, 0 crashed. Speed budget (9at.1 item 5). Version **3.3.0**.

### 9at.3 Build 3.4.0: Normal reads too, per-person trust, the situation, 4k removed

**Step 1, Normal uses reading.** Normal gets `n = 40, keep = 40` weighted deals (no resampling needed: use the weights directly). Add `pVoidW(deals, p, suit)` = weighted share of deals where p holds no card of the suit (1 if a known void, 0 if a known card, exactly as `pVoid`), and `leadRiskW` / `pSlapAfterMeW` built on it. Normal's `leadCard` and `followCard` use the W versions when deals are given, the old ones otherwise (Easy). Also "who holds the high card": when following, if the weighted chance that a player still to play holds a higher card of the suit is over 0.7, treat the trick as "will be beaten" (play the highest under nothing: dump the highest card, since someone else takes it). Unit test for that case.

**Step 2, per-person trust (`read.ts`).** `trustFrom(log, me): Record<PlayerId, number>` worked out from the **whole game log** (not just this round), so it survives Carry on without storage. Start 0.8 for every player. A hint is **broken** when the player later plays, from their unknown cards (a card that was not `known` to be theirs), a card the hint said they probably did not hold (above `above`, or the third card of a `short` suit): trust × 0.7. At each new round, trust moves 20% of the way back to 0.8. Clamp 0.2 to 1. Computer seats get trust too (they play like the model, so it stays high). Replaying the log for this: reuse `remember` round by round inside `trustFrom` (it is pure); cache the result in the bot driver by log length so it is not replayed on every decision.

**Step 3, the situation (`SITUATION_TUNING`).** A risk scale from my position, public only:
- In the round: if I hold the most cards of the players left and at least 1.5 × their average: risk scale 1.2 (play safer: slap risk counts for more). If I hold the fewest and at most half the average: 0.85 (take more risk to get out).
- In the game (target score games and plain games alike): if my total is the worst or within 2 points of the worst: × 1.1; if I lead the game by 5 or more: × 0.9.
- Clamp the product to 0.8–1.25. It multiplies `w.risk` in `leadCard` / `followCard` (Normal) and is passed to Hard as a tie-break only (Hard keeps its search).

**Step 4, remove 4k.** Delete `src/ai/learn.ts`, `tests/ai/learn.test.ts`, `learnedWeights` and every `habits` parameter (`moves.ts`, `decide.ts`, `botgame.ts`, `ai_arena.ts` `--learn`, `--people` stays because the arena needs people seats). `LEARN_TUNING` goes. Mark Phase 4k steps 4 and 5 as dropped (done in TODO).

**Step 5, readout additions.** The ☰ sheet adds, per computer: "Reads Amy: 64% (plays give a lot away)" from trust, and "Playing safer: most cards" / "Taking risks: nearly out" from the situation.

**Step 6, tests and bars (3.4.0).** Unit tests: trust falls after a broken hint and recovers between rounds; `trustFrom` gives the same numbers after Carry on (rebuild from log); situation scale cases; Normal's lead and follow with weighted deals. Fair-play test. Arena 2000 games: new Normal vs `--old-normal` ≥ 0.03 better; new Hard vs `--old-hard` ≥ 0.03 better (it now also has trust); against a "bluffer" people style (add `--people-style bluffer` to the arena: leads low from high cards 40% of the time) the new bots are not worse than old ones by more than 0.01 (trust must protect them). Old bars still hold (Normal beats random by 0.3, Normal beats Easy by 0.15, Hard beats Normal). Easy regression golden matches. Version **3.4.0**.

### 9at.4 Build 3.5.0: grudges and human timing

**Step 1, grudges (`src/ai/grudge.ts`, new).** `grudgesFrom(log, me): Record<PlayerId, number>` from the whole game log (same caching as trust): +1 each time that player's slap made me pick up; +2 each time they refused my take-cards ask; +0.5 each time they took my cards when I had few; at each new round all grudges × 0.7. The rival is the player with the highest grudge if it is at least 2.
**Effect on play (Normal and Hard only, `GRUDGE_TUNING`):**
- Only between close choices: Hard: among cards whose search average is within `margin` 0.05 of the best; Normal: when two suits' lead risks are within 0.05, or two follow cards are equally safe. Among those, pick the one that hurts the rival most: lead a suit the rival probably holds high in (weighted deals); when slapping and the trick's top player could be either the rival or someone else depending on the card, slap the rival.
- Never a card outside the margin. Arena bar: grudges on vs off costs at most 0.02 average place.
**Effect on talk (all levels, `react.ts`):** when the rival is a person and an event involves them (they are slapped by me, they pick up, they lose the round, they refuse me again), a rival line is used instead of the normal one with chance `0.4 + 0.1 × grudge` (max 0.8): new phrases in `src/content/catch-phrases.md` under computer-only: "That's for earlier, {name}!!", "Payback, {name}!!", "Remember me, {name}?", "Still angry, {name}!!", "Who's laughing now, {name}?". Add `{name}` filling to the reaction path (the person's table name). The existing refuse rule in `chooseTakeAnswer` uses `grudge ≥ 2` instead of "slapped me twice this round" (rate unchanged).

**Step 2, human timing (`persona.ts`, `decide.ts`).** `Decision` gets `effort: number` (0..1) and `stakes: boolean`.
- Effort: one legal card → 0. Hard: `1 - min(1, gap / 0.3)` where gap is best search average minus second best. Normal: 0.8 when the chosen suit's or card's risk is between 0.15 and 0.6 (a real judgement), 0.3 otherwise; votes, deals, taps, ready-up 0.2.
- Stakes: my last card, the final two, a take-cards ask, a forfeit or pick-up choice, leading when someone is known to be out of every suit I hold.
- `thinkMs(kind, speed, rng, effort, stakes)`: forced 300–700 ms; otherwise `500 + effort × 1800 + rng × 500` ms; stakes add 600 ms; with stakes and effort > 0.7, a 1 in 4 chance of a long "hmm" up to 4000 ms total. Cap 4000 ms. Speed setting factor as now; Fast forward and Skip as now (`fastForwardMs`). Reaction Tap and Easy's random cards keep their current times.
- Online and Nearby: unchanged path (the host's phone decides and sends the move after the wait).

**Step 3, readout additions.** The ☰ sheet adds "Grudge: Amy (3.1)" per computer.

**Step 4, tests and bars (3.5.0).** Unit tests: grudge sums, fade, rebuild from log; rival choice only inside the margin; `{name}` filled; timing ranges (forced, effort 0, effort 1, stakes, cap). Fair-play test including think time. Arena: grudges on vs off ≤ 0.02; full old bars. A timing summary in the DEVLOG (average and p95 think time per level before and after). Version **3.5.0**.

### 9at.5 How Haiku builds all four (user 09:19: one new chat, all at once)
1. Order: 9as (3.2.2), 9au (3.2.3, recording), then 9at 3.3.0, 3.4.0, 3.5.0. Each build: code, its tests, `npm run check`, `npm test`, `npm run build`, its arena bars, `python3 testbed/run_checks.py --since origin/main`; update the five MD files; **commit locally** (do not push) with the version in the message; DEVLOG entry with the numbers.
2. If a build's arena bar fails after **2 tuning attempts** (tuning constants only, as the plan allows), do not force it: commit what passes with the bar marked failed in the DEVLOG, skip the steps that depend on it, carry on with 3.5.0 (it does not depend on reading), and say so at the end with the "Switch to Opus" line.
3. After the last build: one test build (published test link) covering all five, with the combined phone checklist (9at.6 plus 9au.6) and the `?learnlog=1` link. Push to `main` only when the user says "push".

**9at.3 built notes (3.4.0, Haiku, 2026-11-25; not pushed):**
- Built: `src/ai/read.ts` (`weightedSample` returns weights, `Hint.seq`), `src/ai/eval.ts` (`pVoidW`, `leadRiskW`, `pSlapAfterMeW`, `pHigherW`), `src/ai/trust.ts` (new: `trustFrom` replays the whole log, rules in the file), `src/ai/situation.ts` (new), `src/ai/moves.ts` (Normal and Hard rule card read the weighted deals; "will be beaten" dump rule; situation multiplies risk), `src/ai/decide.ts` and `src/ai/search.ts` (`habits` parameter becomes `trust`), `src/ai/learn.ts` and the 4k arena `--learn` removed.
- Driver: `src/ui/bots.ts` caches trust per computer by log length (`trustOf`); `src/ui/thinklog.ts` shows "Reads X: NN%" and the situation line.
- Tuning used (two attempts per bar, as the plan allows): `NORMAL_SAMPLES` 40 to 120; `BEATEN_TUNING.sureAt` 0.7 to 0.9; `READ_TUNING.sharp` tried 0.4 (kept at 0.75 for the plan's 30% unit test); trust `broken` tried 0.9 (reverted to 0.7).
- Arena (2000 games each, final config): Normal vs old Normal 2.514 vs 2.487 (FAIL, needs new better by 0.03). Hard vs old Hard 2.496 vs 2.504 at sharp 0.4 (FAIL). At sharp 0.75 Hard was 2.510 vs 2.490. Bluffer people (2 people seats): Normal 2.448 vs 2.483 (pass), Hard 2.421 vs 2.465 (pass) (both measured at sharp 0.4). Existing `--bars`: all pass. Speed p95: Normal 1.7 ms (budget 10), Hard 11 ms (budget 40).
- Ablation (40 deals, sureAt 0.7): the will-be-beaten rule alone cost Normal about 0.04 places; without it Normal was 2.490 vs 2.510.

**9at.3 decisions after the failed bars (Opus, 2026-11-25 17:30; build as 3.4.1, for Haiku):**
1. **Fix the "will be beaten" rule (bug).** `followCard` asks `pHigherW(deals, p, led, top)`, so it checks whether someone can beat the *current top*, then dumps *my highest* card, which may itself become the top. Change it to: the weighted share of deals where **any** player still to play holds a card of the led suit above **my highest card** of that suit (one joint figure over the deals, not per player). Dump only if that share is over `BEATEN_TUNING.sureAt`, set back to **0.7**. Unit tests: fires when a later player surely holds a card above my highest; does not fire when they only beat the current top. `NORMAL_SAMPLES` stays 120 (speed is fine).
2. **Trust starts at full.** `TRUST_TUNING.start` 0.8 → **1.0**, and between rounds it recovers toward 1.0. Reason: trust could only fall, so against honest players (every bot seat) Hard read 20% less than 3.3.0 did; 3.3.0's Hard gain (+0.026) went away in 3.4.0. Broken hint stays × 0.7, floor 0.2. Update `tests/ai/trust.test.ts` to match.
3. **Sharpness stays 0.75.** The 0.4 gain for Hard (about 0.01) is within arena noise; the unit test stays as written.
4. **The approximate trust replay is accepted** (fair: it uses only the bot's own hand; Live and Carry on agree). Write it as a known limit in the comment in `trust.ts`; no per-round view.
5. **How to measure the bars from now on.** Each game uses seed `seedBase + g`, so `--seed 1` and `--seed 2` share 1999 of 2000 games (this is why 3.3.0 gave the same figure "on both seeds"). Run three seeds far apart: `--seed 1`, `--seed 100001`, `--seed 200001`, 2000 games each, and judge the pooled average of the three. One 2000-game run has a noise of about ±0.02 on the new-minus-old gap, so a single run cannot settle a 0.03 bar.
6. **Pass rule (no more tuning loops):** vs old Normal and vs old Hard, pooled new better by ≥ 0.03 → pass. Pooled new better by at least 0.01 but under 0.03 → accept, mark it "short of the 0.03 bar, accepted by Opus" in the DEVLOG, carry on. New not better by 0.01 → stop and report with the Switch to Opus line (do not tune further). The bluffer bars (Normal and Hard, not worse than old by more than 0.01), `--bars`, the speed budget and the fair-play test must all still pass.
7. Version **3.4.1** (3.4.0 is already on main as 8ce72ff). Commit locally, push only on "push". Then go on to 3.5.0 (9at.4 with 9ay.F).

**9at.3 built notes (3.4.1, Haiku then Opus, 2026-11-25 17:35 to 19:45; pushed on the user's "push"):**
- Built as decided: `eval.ts` `pAnyHigherW` (one joint figure over the players still to play, against my highest card of the led suit); `moves.ts` uses it, `BEATEN_TUNING.sureAt` 0.7; `trust.ts` `start` 1.0, `recoverTrust`, approximate-replay note. Tests: 3 in `tests/ai/normal_read.test.ts`, 1 in `tests/ai/trust.test.ts`.
- With the fixed rule on for both levels, Normal still lost: pooled 2.510 vs old 2.490 (seeds 1, 100001, 200001: −0.026, −0.015, −0.018). Stop per item 6.
- **User decision 18:46 (option 2):** the "will be beaten" dump rule is **Hard only** (`persona.level === 'hard'` in `followCard`). Normal never uses it.
- Final arena (2000 games each, lower is better): Normal vs old Normal pooled **2.490 vs 2.511 (+0.021)**; Hard vs old Hard pooled **2.488 vs 2.512 (+0.023)** (seeds: +0.006, +0.066, −0.002). Both are in the accept band (0.01 to 0.03): **short of the 0.03 bar, accepted.** Bluffer people (seed 1, computer seats): Normal 2.438 vs 2.514, Hard 2.432 vs 2.467 (pass). 0 refused, 0 crashed. Speed p95: Normal about 1.2 ms, Hard about 7 ms.
- **Bars from now on (user 18:46):** the user will switch between Classic and Like people (9az) and tune Like people from recordings, so a new-vs-old arena gap is **advisory**: report it in the DEVLOG, do not stop a build for it. Builds still stop on refused or crashed moves, the fair-play test, the speed budget and `--bars`. The 3.5.0 "grudges on vs off ≤ 0.02" bar stays (it measures one feature, not new vs old).

**9at.4 built notes (3.5.0, Haiku, 2026-11-25; local commit, not pushed; with 9ay.F, which replaces the 9an.2 refuse rule for Normal and Hard):**
- **Built:** `src/ai/grudge.ts` (new: `grudgesFrom`, `rivalOf`, `GRUDGE_TUNING`; public events only); `src/ai/moves.ts` (Normal and Hard rival tie-break on leads; `chooseCardDetail` gives the card with its effort and stakes; `chooseTakeAnswer` takes the 9ay.F refusal for Normal and Hard, Easy keeps the 9an.2 rule); `src/ai/decide.ts` (`grudges` parameter; `effort` and `stakes` on each decision; taps keep the old timing); `src/ai/persona.ts` (`thinkMs` with effort and stakes, `TIMING_CAP_MS` 4000); `src/ai/react.ts` (`rivalReactionFor`, `RIVAL_LINES`, `RIVAL_REFUSE_LINES`, `fillRivalName`); `src/content/catch-phrases.md` (7 computer-only lines with `{name}`); `src/ui/bots.ts` (`grudgesOf` cache by log length; timing by level; rival lines send the rival's id); `src/ui/game.ts` (`showReaction(from, r, about)` fills `{name}` with the table name); `src/net/lobby.ts`, `src/ui/netlobby.ts`, `src/ui/netplay.ts` (the `react` message carries an optional `about`, so every phone shows the same name); `src/ui/thinklog.ts` (hidden readout: "Grudge: Name (x.x)" lines); `tests/ai/botgame.ts` (grudges, `noGrudges`, a simulated think time on its own rng so the games do not change); `testbed/ai_arena.ts` (`--no-grudges` via `PUBBY_NO_GRUDGES`, and a `thinkTime` summary).
- **Not built, and why (for Opus to decide):**
  1. **"Slap the rival" (step 1, slapping) is not built.** PROJECT.md 4.1: the slapped player is the one holding the highest card of the led suit, and an off-suit slap card can never become that card. So the card I play cannot change who is slapped, and there is no target to choose. Needs a rules answer if this is wanted.
  2. **The follow-card rival tie-break is not built** (only leads). The plan's "two follow cards equally safe" does not match today's follow rule, which has no such tie.
- **Choices where the plan left room (all in the code's comments):**
  - Grudges: "took my cards when I had few" = `cardsTaken` with 2 or fewer cards (the take carries no hand size). Rival = highest grudge, at least 2, ties to the earlier seat in `order`.
  - Rival lead tie-break: close means within 0.05 of the best (Normal: lead risk; Hard: search average, leads only, and never a known-slap card). "The rival holds high" = `pHigherW` on the same weighted deals Normal uses, for ranks above 10. Nothing changes unless the rival holds some card high in the suit.
  - Rival lines: chance `0.4 + 0.1 × grudge` (max 0.8), used instead of the normal line. Events: my slap on the rival; the rival picks up; the rival loses the round; the rival refuses my ask (the five 9at.4 lines). A computer refusing the rival's ask uses the two 9ay.F lines.
  - Human timing: Easy and the reaction tap keep the old times (plan item 3). For Normal and Hard: forced 300 to 700 ms (the plan's number; Easy's forced stays 400 to 700). Efforts not given in the plan: votes, deals, taps, ready-up, answers and peeks 0.2; swap, leader, dealer 0.5; the final two 0.6 with a stake; a take-cards ask 0.5 with a stake. Card effort: Normal 0.8 when the risk it judged is between 0.15 and 0.6, else 0.3; Hard 1 − min(1, gap / 0.3).
  - Stakes (cards): my last card; the final two (two players hold cards); a lead when every suit I hold is one someone is known to be out of.
- **9ay.F refusal (Normal and Hard, a person asks):** a reason is a grudge of at least 2, or I sit right after the asker (the asker is the previous seat in `order`) and I hold no card of some suit the asker is not known to be void in, or our game scores are within 2. Normal refuses only if it costs nothing: a joker and at most 2 cards; or one card that is the highest left of its suit; or the sit-after-and-slap case. Hard refuses only if the average over 20 weighted deals of "refuse and play on" (`scoreRound`) is no worse than "go out now" (my cards to the asker) less slack 0.15. Chance: windup 0.8, careful 0.4, reckless and counter 0.6. Hard never refuses in the Ultimate Round once three or fewer players hold cards; that is a stand-in for the Ultimate Winner check, which is not modelled.
- **Tests:** `tests/ai/grudge.test.ts` (17: grudge sums, fade, rebuild, rival, timing ranges and cap, rival lines, `{name}`); `tests/ai/fairplay.test.ts` (grudges: the same move and think time for hidden cards moved, at least 500 positions, rivals present); `tests/ai/takeask.test.ts` (the 9an.2 tests became 9ay.F tests; Easy keeps its rule). `npm test` 739 of 739. **Not unit-tested:** the rival lead tie-break directly (only the fair-play test and the arena cover it).
- **Arena (2000 games each, four seats normal, hard, normal, hard, seed 1, lower is better):** grudges on Normal 2.587, Hard 2.413; grudges off (`--no-grudges`) Normal 2.594, Hard 2.406. Grudges on minus off: Normal −0.007, Hard +0.007, inside the 0.02 gate. Only one seed (two cores: about 25 minutes per 2000 games), so noise is about ±0.02 (9at.3 item 5); the gate passes with room to spare. Zero refused moves, zero crashes, 2000 of 2000 finished. Hard beats Normal by 0.174 with grudges on.
- **Speed p95 (decision time, budget as 9at.1 item 5):** Normal 2.3 ms (budget 10), Hard 15 ms (budget 40). With grudges off: Normal 1.9 ms, Hard 13.1 ms.
- **Timing summary (simulated think time for computer seats, `thinkTime` in the arena report):** before (3.4.1, the old ranges) Easy 0.9 to 1.8 s, Hard-kind 1.3 to 2.5 s (about 1.35 s and 1.9 s on average). After (3.5.0), Normal avg 1.41 s, p95 2.17 s; Hard avg 1.41 s, p95 3.21 s. The average stays about the same because the effort is low for most cards, and the long pauses come from the stakes.
- **Asks per computer round:** Normal 0.003, Hard 0.181 (unchanged; no ask rule changed).
- **Arena `--bars`:** see the DEVLOG entry for 3.5.0.
- **Version 3.5.0** in `package.json`. `package-lock.json` is not in the repo and was not created (`npm install --no-package-lock`).

### 9at.6 Combined phone checklist (after all four builds)
**3.2.2 (9as):**
1. Single player, go out first, tap Watch and pick a computer: the sheet and the watched hand stay up while tricks fly to the waste pile.
2. Open Stats, choose Points, let tricks end: it stays open on Points, no flash or slide-up.
3. Fast forward and Skip stay on screen through trick ends.
4. Watch and Stats are plain icons in gold rings, same size, nothing cut off (portrait and landscape).
5. Computers ask for cards rarely, and not just because someone slapped them.

**3.3.0 to 3.4.0 (reading):** open the test link with `?learnlog=1`, 3 Normal or Hard computers.
6. Lead a low card from a suit early (trick 2 or 3) while holding high ones of it. ☰ What they think: computers say you probably have no high cards of that suit.
7. Later play a high card of that suit: their trust in reading you drops (the percentage goes down).
8. Get slapped with a card: they treat it as yours (no belief needed, it is known).
9. Hold the most cards: the readout says "Playing safer: most cards" for that computer when it is in that spot (watch theirs).
10. Feel: they seem to get past you more often when you give things away, and still make human mistakes.

**3.5.0 (grudges and timing):**
11. Slap one computer several times: it taunts you by name ("That's for earlier, …"), the readout shows its grudge on you, and the grudge fades over the next rounds.
12. Ask that computer for its cards: it refuses more often than the others.
13. Timing: a computer with one possible card plays almost at once; a close choice or its last card takes longer, now and then a long pause; never more than 4 s. Fast forward still skips the waits.
14. Online with two phones and computers on the host: everything above works, and the guest sees the same pauses.
