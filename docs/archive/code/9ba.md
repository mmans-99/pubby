## 9ba. Computer players that don't keep people waiting (PLAN, Opus, user 2026-11-26 12:07 "put the fix in for Haiku to code"; written for Haiku; target **3.6.1**, built before 9az 3.7.0; APPROVED 12:07)

**Why (project doc `claude/pubby-recordings-analysis-2026-11-26.md`):** on 3.5.0 a computer that leads after a slap or after someone goes out takes a median of 4.9 s (p90 9.1 s), longer than people (3.6 s). On 3.3.1 it was 3.2 s. Two waits of 72 s and 95 s had no pause or vote in the log. Causes in `src/ui/bots.ts`:
1. `botsTick` calls `stop()` whenever `canMove` is false (a pop-up on any phone, `anyoneBusy()`, the trick animation, the shuffle). The thinking timer is thrown away and a full new `thinkMs` starts only after the wait ends, so the wait (up to 3.5 s, `POPUP_NET_MS`) and the thinking (up to 4 s since 3.5.0) add up.
2. Any new log entry (`pending.logLen !== s.log.length`) restarts the thinking from zero, even events that don't change the move (watch asks, ready taps).
3. A phone whose busy flag stays on holds every computer and every person with no limit. Network pop-ups close by themselves in 3.5 s (the vote alert in 5 s), so a phone busy for longer than 8 s is stuck. The 8 s guard (`ANSWER_MS`) covers only unanswered updates, not a phone that stays busy. (The 72 s and 95 s waits may also have been the host's phone leaving the screen, which stops the computers on purpose. The guard is still needed.)

No game rule changes. `PROJECT.md`: one line in 12c (computer players): "In multiplayer a computer thinks while pop-ups are up, so it plays soon after they close."

### 9ba.A Think during the wait
1. In `botsTick`, split `canMove` into two parts:
   - **hard stops** (keep `stop()`): not on the game screen, paused, ended, `gameOver`, auto deal still dealing;
   - **waits** (new `waitingToMove(g)`): `st.popups.length`, `trickAnimating()`, `shuffling()`, `anyoneBusy()`.
2. During a wait, still call `learnAndPick` and `schedule` the move, so the thinking time runs while the pop-up is up. Mark `pending.waitedFrom = Date.now()` when a wait is first seen with a move pending.
3. `fire()`: if the thinking time is up but a wait is still on, don't play. Set `pending.ready = true` and return. The next `botsTick` (every draw calls it, including the one when the last pop-up closes or busy clears) plays a ready move once `waitingToMove` is false, after a **settle gap** of 300 to 600 ms (random, `rng`). The move never lands on the same frame the pop-up closes.
4. **Leftover cap:** when a wait ends and the thinking time is not up yet, the time still to go is capped at `AFTER_WAIT_MAX_MS` = 1200 ms (after the speed setting). A long "hmm" can't add 4 s after a 3.5 s pop-up. Pure helper in `src/ai/persona.ts`: `afterWaitMs(leftMs: number, settleMs: number): number` returns `max(settleMs, min(leftMs, AFTER_WAIT_MAX_MS))`. Unit-tested.
5. **Reactions stay where they are:** the computers' reaction bubbles must not appear on top of a pop-up (the user wants nothing to overlap). Give the driver a separate cursor `reactUpTo` and call `reactTo` only when `waitingToMove` is false, for the events since `reactUpTo`. `seenUpTo` (memory learning) moves on as now. With Fast forward or Skip running, nothing changes (`skipping()` paths untouched).
6. Single player and pass-and-play use the same code. There pop-ups stay up until tapped, so the move waits for the tap, then plays after the settle gap and at most 1.2 s more.

### 9ba.B Don't restart for events that don't change the move
1. New list `QUIET_EVENTS` in `bots.ts`: `peekRequested`, `peekAnswered`, `peekStopped`, `playerReady`, `playerUnready`, `pauseTimeLimitSet`, `dealModeChanged`.
2. In `botsTick`, when `pending` exists and the log has grown: if every new entry since `pending.logLen` is in `QUIET_EVENTS`, keep the timer and set `pending.logLen = s.log.length`. Otherwise `stop()` and decide again, as now.
3. Exception: if a quiet event involves the pending computer (a watch ask **to** it), decide again (it has to answer the ask first). Pure helper `onlyQuiet(events, botId): boolean`, unit-tested.

### 9ba.C A stuck phone can't hold the game
1. `src/net/busy.ts`: keep `busySince: Map<string, number>` in `setBusyPlayers`. A player newly busy gets `now`; a player still busy keeps the old time; one no longer busy is removed.
2. `anyoneBusy(now = Date.now())` and `isBusyPlayer` ignore a player busy for more than `BUSY_STUCK_MS` = 8000. Log once per stuck spell: `console.warn('Pubby: pX busy for 8 s; carrying on without them.')`.
3. When a player becomes busy, start a `BUSY_STUCK_MS` timer. When it fires and the player is still busy, the busy listeners run and the game redraws (`update({})` from the game screen), so `botsTick` and the people's turn checks see the change. Without that, nothing would redraw.
4. This applies to the people too (`game.ts` busyWait): the game goes on for everyone. The stuck phone catches up calmly when its pop-up closes (9an.5 E-f, unchanged). Its hourglass stays on its seat.
5. The `pending` ack waits (`setPendingPlayers`) are unchanged: they already end at 8 s.

### 9ba.D Measuring it
1. New `testbed/recording_gaps.py`: reads a shared recordings file. For each game (version, seat kinds), it prints the median and p90 time before a card play for people and computers, in three situations: following in a trick, leading after a clean trick, leading after a slap or someone going out. It also lists every computer wait over 6 s with the four events before it. (Opus's script from the 2026-11-26 analysis did this: the previous card play or leaderChosen marks the start; a `slapped` or `playerOut` since then makes it "after slap/out".)
2. Run it on the 2026-11-26 file and put the numbers in the DEVLOG (they should match the project doc table). After the user plays 3.6.1 and shares again, the target is: computer "after slap/out" median under 4.0 s, p90 under 5.5 s, and no computer wait over 10 s that isn't a pause, a vote or the host stepping away.

### 9ba.E Tests
- `tests/ai/timing.test.ts`: `afterWaitMs` (leftover above the cap gives 1200; leftover below the settle gap gives the settle gap; speed setting applied before the cap); `onlyQuiet` (all quiet → true; one `cardPlayed` → false; a `peekRequested` to the pending computer → false).
- `tests/net/busy.test.ts`: busy for 7.9 s counts; for 8.1 s doesn't; busy off then on again restarts the clock; two players, only the stuck one is ignored. Pass `now` in, don't use fake timers.
- Existing: `npm run check`, `npm test`, `npm run build`, `python3 testbed/run_checks.py --since origin/main` (the flaky checks listed in the 3.5.0 DEVLOG entry: rerun once alone before calling a failure new), `testbed/flash_check.py` (no reaction bubble over a pop-up), and the online checks in `online_check.py` (a phone with a pop-up still holds the game for up to 8 s, then the game goes on).
- The AI's choices don't change: the arena isn't needed. The Easy golden and `regress.test.ts` must still pass unchanged.

### 9ba.F Version, docs, push
3.6.1. Update the five MD files (TODO: tick 9ba; DEVLOG numbers from 9ba.D). Test build before the push (CLAUDE.md rule 5). Push to `main` only on "push".

**9ba built notes (2026-11-26, Haiku):**
- Built as written, with these implementation choices: the move's timer is `step()` in `bots.ts`; during a wait it polls every 100 ms (`WAIT_POLL_MS`) and keeps the thinking due time (`dueAt`). `botsTick` starts the watch when a wait is seen, so the 1.2 s cap (A.4) also applies when a pop-up opens and closes before the thinking time ends. The settle gap is 300 to 600 ms from `rng`.
- A.5 reactions: a separate cursor `reactUpTo` in the driver. It does not move while a wait is on, so the held reactions show once the table is free. Skipping moves it on silently.
- C.4: `isBusyPlayer` is unchanged, so a stuck phone keeps its hourglass (as C.4 says). Only `anyoneBusy(now)` ignores a phone busy for over `BUSY_STUCK_MS`. `setBusyPlayers` and `anyoneBusy` take an optional `now` (tests pass one in). The stuck timer redraws the game through `onBusyStuck` in `bots.ts` (C.3).
- D: `testbed/recording_gaps.py` (usage in its header). Tested on a synthetic file only: the 2026-11-26 recordings file is not on the build machine, so its numbers are not in the DEVLOG yet; the project doc table has the analysis numbers.
- Pure helpers: `afterWaitMs`, `AFTER_WAIT_MAX_MS`, `onlyQuiet` in `src/ai/persona.ts`. `QUIET_EVENTS` lists `peekRequested` (except to the pending computer), `peekAnswered`, `peekStopped`, `playerReady`, `playerUnready`, `pauseTimeLimitSet`, `dealModeChanged`.
- Checks: `npm run check` OK; `npm test` 769 of 769; `npm run build` OK at 3.6.1; `testbed/flash_check.py` PASS; `testbed/online_check.py --only a` 28 of 28.
- Test build: https://claude.ai/artifact/HLZEMw3hfh7yXjPjpmAdx1 (single player only: the published page can't open WebSocket or WebRTC, so online and Nearby rooms can't run inside it; checklist items 1 to 5 need the live app after the push).

### 9ba.G Phone checklist (online room, at least 2 phones and 2 computers)
1. Slap a computer's lead. The SLAP pop-up shows. A computer that leads next plays about half a second after the pop-up closes, not several seconds later.
2. Tap the pop-up away early on every phone: the computer still plays within about 1.5 s.
3. While a computer is thinking, another phone asks to watch someone's hand or taps ready: the computer doesn't start thinking again (it plays at the usual time).
4. No computer reaction bubble appears on top of a pop-up.
5. One phone opens a pop-up, then locks its screen for a moment without leaving the app (or has a slow connection). The game goes on for everyone else after about 8 s. Its hourglass stays on, and it catches up calmly when it comes back.
6. Single player: pop-ups still stay until tapped. The computer plays soon after the tap.
7. Fast forward and Skip to end of round work as before.
