## 9ab. Version 2.32: the asker's vote is YES, and a vote waits until everyone has voted (PLAN, user 2026-11-13 22:04; BUILT 2.32.0, not committed; spec `PROJECT.md` 12n)

Built after the user said "Build CODE.md 9ab" (CLAUDE.md rules 1 and 2). This is a rules change: the spec in `PROJECT.md` 12n is the decision; section 1.1 and 2a are updated in the same build. Nothing new is sent between phones (the ballots already are). Status: Parts A to C done; `npm run check`, `npm test` (386 pass) and `npm run build` pass. Testbed not changed (see `TODO.md` Phase 4m).

### 9ab.0 Read first

- `src/rules/voting.ts` `tallyVote(ballots, playerCount)`: today it returns `passed` as soon as more than half say yes, `failed` as soon as more than half say no, else `hostDecides`. Two-player branch: `failed` on any no, `passed` on two yes, else "still waiting" (it reuses `hostDecides`).
- `src/session/session.ts`: `callVote` (about line 476) sets the asker's ballot as yes only when `s.order.length === 2`. `castVote` (about line 237) resolves on `passed`/`failed` and does nothing on `hostDecides`. `closeVote` (about line 249) tallies, then the host decides if there is no majority. `needsHost` (about line 555) sets `awaitingHost`.
- `src/ui/roundstart.ts`: the vote screen (about lines 41 to 171) shows YES / NO buttons to every player, "Waiting for …", the host's "Count now" (`countNowButton`), and `hostDecidesStage` (about line 273).
- `src/content/quick-rules.md`: the Votes card.
- Tests: `tests/rules/scoring-voting.test.ts`, `tests/session/session.test.ts`, `tests/session/draw-target-two-players.test.ts`, `tests/ai/moves.test.ts`, and `tests/ai/botgame.ts` (computer players play whole games with votes).
- Testbed: `testbed/main.ts` and `testbed/bot.js` vote as well; check every call of `tallyVote` and every "YES" tap.

### 9ab.1 Part A: the rules (`src/rules/voting.ts`, `src/session/session.ts`)

1. `tallyVote(ballots, playerCount, final = false)`:
   - Two players: unchanged.
   - Otherwise, if `!final` and the number of ballots is less than `playerCount`, return `waiting` (a new value of `VoteTally`).
   - Otherwise: more than half yes → `passed`; more than half no → `failed`; else `hostDecides`.
   - Update the doc comment to match.
2. `callVote`: when `by !== null`, the ballots start as `{ [by]: 'yes' }` for every kind (reshuffle, target, ultimate), not only for two players. When `by === null` (the automatic Ultimate vote), start empty.
3. `castVote`:
   - Refuse with `fail('You already voted')` if the player already has a ballot (the asker).
   - Tally with `tallyVote(ballots, n)`. `passed` or `failed` → `resolveVote` as now. `waiting` → keep the vote open. `hostDecides` → now the everyone-has-voted tie: call `needsHost(...)` so the host decides (before, this case was only reached on a tie as well, so check the code path).
4. `closeVote`: `tallyVote(v.ballots, n, true)`. `passed`/`failed` → resolve. `hostDecides` → `needsHost` (as now). Remove nothing else.
5. The two-player `closeVote` line (`if (s.order.length === 2) return resolveVote(s, false, ...)`) stays.
6. Computer players (`src/ai/decide.ts`) keep voting as now. They always cast a ballot, so the vote completes.

### 9ab.2 Part B: the screens (`src/ui/roundstart.ts`, `src/content/quick-rules.md`)

1. The asker's phone (the player whose id is `calledBy`, when it is not null) shows no YES / NO buttons. It shows the question and "You asked: your vote is YES". The live ballot list shows the asker as YES on every phone.
2. Everyone else: YES / NO as now. While the vote is `waiting`, every phone shows "Waiting for <names of players with no ballot yet>" (the existing "Waiting for …" text, with the names listed). Remove the "No majority" line from `waiting`; it only belongs to `awaitingHost`.
3. The host keeps "Count now" (`closeVote`). The host's count-now button shows once at least one ballot exists (as now).
4. Quick rules, Votes card: "The person who asks is a YES. Nothing is decided until everyone has voted. A majority of more than half the players passes or fails the vote; a tie goes to the host. The host can count the votes early."
5. The result pop-up is unchanged.

### 9ab.3 Part C: tests

- `tests/rules/scoring-voting.test.ts`:
  - `tallyVote` with 3 players and 1 yes: `waiting`. With 3 yes: `passed`. With 2 yes and 1 no: `passed`. With 1 yes, 2 no: `failed`.
  - 4 players, 2 yes and 2 no, all voted: `hostDecides`. With `final = true` and 2 yes of 4 (two missing): `hostDecides`; with 3 yes of 4 and `final = true`: `passed`.
  - Two players: the existing tests still pass.
- `tests/session/session.test.ts` (new cases):
  - 3 players call a reshuffle: the asker's ballot is yes, the vote is open. One other votes yes: still open. The last votes yes: `passed`.
  - 4 players: asker yes, one yes, one no: still open; the fourth votes no: `hostDecides` → `awaitingHost`, then the host's `hostDecides` resolves it.
  - The asker's `castVote` is refused.
  - Automatic Ultimate Round (asker `null`): no ballot from anyone at the start.
  - `closeVote` with 3 of 5 yes (the asker plus two) and two missing: `passed` (more than half of five).
- `tests/ai/botgame.ts` and `tests/ai/moves.test.ts`: whole games with computer players still finish (votes complete).
- Run `npm run check`, `npm test`, `npm run build`.

### 9ab.4 Version and process

- **2.32.0** in `package.json`.
- Update all five MD files: `PROJECT.md` 1.1 and 2a (the rule text), 12n status; `CODE.md` 9ab status; `TODO.md` Phase 4m; `DEVLOG.md`; `CLAUDE.md` unchanged unless the rules change.
- Playable test build (`CLAUDE.md` rule 5): publish `dist/index.html` as the private test link; the user tests before "Push it".

### 9ab.5 Phone checklist (2.32)

1. Three players (one-phone or network). Player A calls "Deal again?": A's phone shows "You asked: your vote is YES" and no YES / NO buttons. The live ballots show A as YES. Player B votes YES: the vote stays open, "Waiting for C". C votes: the vote passes.
2. Four players: A asks; B YES; C NO. The vote stays open. D votes NO: the host decides (the host sees "Count now"-style host decision screen; the others see "the host is deciding").
3. Four players: A asks; B votes YES, C votes NO, D votes YES: passed (3 of 4 > half).
4. Target score vote on the results screen with 3 players: the proposer's yes counts; the vote waits for the third player.
5. Count now: with 3 players, A asks, B votes YES, the host taps "Count now" (C not voted): passed only if more than half of all 3 said yes (A and B: 2 > 1.5 → passed). Check it matches `PROJECT.md` 12n's open detail.
6. Two players: unchanged (asking agrees; the other player answers; no host decision).
7. Target reached: the automatic Ultimate vote has no asker; everyone votes (no automatic yes).
