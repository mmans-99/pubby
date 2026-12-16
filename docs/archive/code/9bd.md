## 9bd. Random seats per game or every round (PLAN, Opus, user 2026-11-28 00:42, answers 00:50; spec `PROJECT.md` 12af; written for Haiku; target **3.8.0**, after 9bc; APPROVED 00:57)

**User:** "Random seats every round, and random seats per game. Can only have one on, or if both are off then the order of what host chooses, which is now, is kept." Answers: every game type; a short "New seats" pop-up.

### 9bd.A Setup switches
1. Two switches, **Random seats each game** and **Random seats each round**, off by default. Turning one on turns the other off. Both off = the host's order with ▲▼, as now.
2. On every setup screen: single player (`src/ui/solosetup.ts`), one-phone pass-and-play, and the Nearby and Online lobbies (`src/ui/netlobby.ts`, `src/net/lobby.ts`, sent to joining phones like the joker rule, read-only there).
3. With either switch on, the ▲▼ arrows are hidden and one line says "Seats are drawn when the game starts" or "Seats are drawn again every round".
4. Shown only for 3 or more players: with 2 players every seating is the same table.
5. Remembered on the phone the same way the joker switch is.

### 9bd.B Session (`src/session/session.ts`, `types.ts`)
1. `SessionSetup.seating?: 'host' | 'game' | 'round'` (default `'host'`), kept on the session.
2. New event `seatsShuffled { order }`.
   - `createSession`: with `'game'` or `'round'`, shuffle the order with the session rng right after `gameStarted`, emit the event, then round 1 as now. The host still deals round 1.
   - `startNextRound`: with `'round'` (round 2 on, the Ultimate Round included), shuffle and emit before the winner picks the dealer.
3. The new seating must differ from the last one **as a circle**: a rotation is the same table, so compare the order rotated to start at the same player. Redraw up to 10 times if it matches; with 3 players that means the direction flips.
4. Everything follows `session.order`: turns, the deal, the table layout on every phone (each phone redraws around itself), pass-and-play hand-over screens, rejoin and saved games.
5. Computer players: `remember` handles `seatsShuffled` by setting `m.order = e.order`. Check every other place that caches the order (`grudge.ts`, `trust.ts`, `bots.ts`).
6. Recordings: the event is logged with seat labels (`scrub`). `recording_replay.ts` ignores it (not a card move). `seats` in the file stays the lobby order.

### 9bd.C "New seats" pop-up
1. On every `seatsShuffled`: a no-choice pop-up, "New seats", with the clockwise order starting from you ("You, Ben, Cat, Dev, Eli"), using the seat discs with initials.
2. It closes like the other no-choice pop-ups (9aq): tap anywhere in single player; in multiplayer 3.5 s, or earlier when everyone has tapped. The winner's dealer choice waits until it has closed.
3. It goes through `layer()` and `popupStack` and is added to `testbed/flash_check.py` (CLAUDE.md pop-up rule). Nothing flashes or overlaps.

### 9bd.D Tests
- Session tests:
  - `'host'`: order unchanged.
  - `'game'`: one shuffle, at the start only.
  - `'round'`: a new circular order every round, Ultimate Round included.
  - Turning one mode on turns the other off.
  - 2 players: switches hidden.
- 200 bot games with `'round'`: no refused moves, and turns follow the new order.
- Recording replay of a `'round'` game passes.
- `online_check.py` (new short phase): host and a joining phone see the same new order and the pop-up.
- `flash_check.py`, `solo_check.py`.

### 9bd.E Version, docs, test build
3.8.0. Five MD files. Test build (single player with random seats each round), then push on "push".

### 9bd.F Phone checklist
1. Lobby: turning on one switch turns off the other. With both off, ▲▼ work as before.
2. Each game: one "New seats" pop-up at the start, and the same seats all game.
3. Each round: "New seats" before the winner picks the dealer, every phone shows the same order, and play goes round the new way.
4. Single player and one-phone games: the same.

**9bd built notes (Haiku, 2026-11-29; plan as approved, 3.8.0):**
- Code: `src/session/session.ts` (`createSession` draws after `gameStarted`; `startNextRound` draws from round 2 on in 'round' mode, before the dealer is picked; `drawSeats`, `sameTable`), `types.ts` (`SeatingMode`, `SessionSetup.seating`, `Session.seating` optional so older saves read as 'host', event `seatsShuffled`), `src/session/seating.ts` and `src/ui/seating.ts` (switches), `src/ai/memory.ts` (`remember` sets `m.order`), `src/ui/game.ts` (`popupsFor`, `seatsBody`, log line), `src/ui/popupevents.ts` (event waits for the phone's ack), `src/ui/store.ts` (`seats` popup kind, `seating` on both setups), `app.ts`, `solosetup.ts`, `netlobby.ts`, `src/net/lobby.ts` (field, parsed for joiners, default 'host').
- Choices I made where the plan was silent (all small; say if you want them changed):
  - 'round' draws round 1 too, at the start (9bd.B.2 says so; 12af says "drawn again at the start of every round"). So 'round' = one draw at start plus one per round from round 2.
  - The first draw is compared with the host's lobby order (it must be a different table from that).
  - After 10 draws that all match the last table (3 players: 1 in 1024), the seats are reversed instead. Reversing is always a different table from 3 players on.
  - The "New seats" pop-up uses the existing pop-up queue (`layer('popup', popupLayer())`, the same `info`-style no-choice rules), so the host waits for each phone's answer like other pop-ups. No new layer key, so `flash_check.py` covers it under `popup`.
  - Joining phones show the setting only when it is on (line in the settings summary).
- Tests: `tests/session/seating.test.ts` (11), `tests/session/seating-switch.test.ts` (5), 200 bot games with 'round' (3, 5, 8 players), recording replay, `testbed/online_check.py --only j` (10 of 10; Amy, Ben and one computer: same order on both phones). `npm test` 836 of 836; `flash_check.py` PASS; `solo_check.py` 37 of 37; `lobby_check.py` 73 of 73 (its Joker toggle selector now names the joker rule, since two more toggles exist).
- Quick rules (`PROJECT.md` 13) not changed yet: the plan does not ask for it; a one-line addition after the phone test.

**9bd.F phone result (user 2026-11-29):** "the random seats work" in a 5-person Online game with seats each round. Recording `testbed/recordings/2026-11-29.json` (game 0, host's phone, full hands): 15 draws, 15 rounds, never the same table twice in a row (13 of 24 tables seen), next-player changes at chance level, all 1,212 plays in the drawn order, 133 hand snapshots match the replay. Items 1, 2 and 4 not reported.
