## 9bg. Small refinements to Like people (PLAN, Opus, user 2026-12-02 00:30 and 00:37; spec `PROJECT.md` 12ai; written for Haiku; target **3.10.0**, after 9bf; APPROVED 00:37)

**User (00:37):** "I don't like the percentages changing. Like voting yes to deal again going up, that should only depend on what cards they're holding. If it's rubbish then yeah go ahead now yes, if it's not, then no. Same with leading its lowest suit, the ai player on this latest game was actually really good. Did things to get past other players like playing a low card etc. I just need to refine it a little more."

So: no tuning to hit people's averages. Lead choice, ask rules (apart from 9be) and the play brain are unchanged. Only the three items below.

### 9bg.A Deal again by the cards only (`src/ai/moves.ts`, `chooseVote`, `chooseCallVote`)
1. **Vote:** yes when the hand is worse than average (`handBadness(hand) > 0` or, for Like people, `handDanger(hand) > dangerAverage(hand.length)`), otherwise no. **No random roll** (remove the `PEOPLE_TUNING.dealAgainYes` roll). Same hand gives the same vote every time.
2. **Call:** a rubbish hand calls (the existing `handBadness > 0.25 × reshuffleBar` rule, Easy keeps its coin toss). Like people's weak-hand call (`dangerTop`) stays but without the `dealAgainCall` roll: a hand in the worst quarter always calls.
3. No mood, grudge or personality effect on Deal again votes or calls (personality's `reshuffleBar` stays, as it is about the cards).
4. Tests: the same hand gives the same ballot over 100 seeds; a rubbish hand votes yes and calls; a good hand votes no and does not call.

### 9bg.B Timing (`src/ai/persona.ts`)
1. Like people: forced moves (one legal card) 600 to 1400 ms (was 300 to 700); following suit with a choice at least 900 ms. On 1 Dec its median follow was 0.7 s, quicker than every person (1.1 to 2.6 s).
2. Leads unchanged (cap and after-wait unchanged).
3. Test: 1000 rolls in range.

### 9bg.C Watching after going out (Like people)
1. When a Like-people computer goes out and 2 or more others still hold cards, it asks to watch one of them: its rival if still in, otherwise the player with the fewest cards. It stops after 3 to 6 tricks or when that player goes out.
2. **Watched cards never reach the computer's memory** (fair-play test: a watch adds nothing to `m.known`).
3. After a refusal it does not ask the same player again that round.
4. Optional line when accepted: "Watching you, {name}..." (appended to the phrase list, as 9bf.B).

### 9bg.D Version, docs, test build
Version **3.10.0**. The five MD files. `PROJECT.md` 12ai. Test build. No arena (9bh.D: no card-choice change). Phone checklist:
1. A computer with a bad hand votes yes to Deal again; with a good hand, no.
2. Computers no longer snap their follow cards down instantly.
3. After going out, a computer asks to watch someone.

### 9bg built notes (3.10.0, Haiku, 2026-12-03)
- Votes (9bg.A, `src/ai/moves.ts` `chooseVote`, `chooseCallVote`): the random rolls `dealAgainYes` and `dealAgainCall` are removed from `PEOPLE_TUNING`. Yes when `handBadness > 0`, or (Like people) `handDanger > dangerAverage`. A call when Like people's `handDanger > dangerTop`; Easy keeps its coin toss on a rubbish hand.
- Timing (9bg.B, `src/ai/persona.ts` `thinkMs`): Like people's forced (one-card) moves are 600 to 1400 ms before the speed setting (Classic keeps 300 to 700). A Like people follow with a real choice has a 900 ms floor: `Decision.minMs` (`src/ai/decide.ts`), applied in `src/ui/bots.ts` `schedule`. Leads have no floor.
- Watching (9bg.C): `chooseWatch` and `chooseWatchStop` in `src/ai/moves.ts`, called from `decide` in the playing phase after the person-watch answer. A Like people computer that is out asks when two or more others still hold cards: its rival (grudge at least 2) if still in, otherwise the player with the fewest cards; one ask per player per round (`m.watchAsked`, cleared at round start). Watching for a computer is only for one-person games, the same rule as `peeksOn` (copied into `moves.ts`, because `src/ai` may not import the session logic; `tests/ai/imports.test.ts`).
- Watch length: the plan says 3 to 6 tricks. Built as: from 3 tricks a stop is a coin toss on each decision, and at 6 tricks it always stops (`PEOPLE_TUNING.watchTricksMin` and `watchTricksMax`). A watch also ends when the watched player goes out (`tidyPeeks` in the session).
- Memory (`src/ai/memory.ts`): `watchAsked` and `watchStart` are set from the public `peekRequested` event (for my own watch) and cleared by `peekStopped`. The watched hand is never in memory: a watcher's session copy is redacted, and no decision reads the hand.
- Session (`src/session/session.ts`): the rule "Computer players do not watch hands" is removed, so the AI may request a watch. `tests/session/peek.test.ts` now checks that the request is made.
- Not built: the optional "Watching you, {name}..." line (9bg.C item 4). It needs its own phrase-list entry and can follow.
- Tests: `tests/ai/watchvote.test.ts` (new, 12): the ballot follows the cards on 100 rolls; a weak hand always calls; the follow floor; the watch choice (rival, fewest cards, two holders needed, Like people only, one ask per player); the stop rule; the decision path; memory unchanged. Updated: `tests/ai/people.test.ts` (forced timing, call with no roll), `tests/session/peek.test.ts` (computer may ask). `npm run check` clean; `npm test` 866 of 866 (fast); `npm run test:all` 877 of 877.
- No arena (9bh.D: no card-choice change). Browser checks: see DEVLOG 2026-12-03 (Haiku, build of 9bg).
- Version 3.10.0 in `package.json`. Phone checklist (9bg.D):
  1. A computer with a bad hand votes yes to Deal again; with a good hand, no.
  2. Computers no longer snap their follow cards down instantly.
  3. After going out, a computer asks to watch someone.
