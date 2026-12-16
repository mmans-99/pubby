## 9au. Record games with people for AI tuning (PLAN, Opus, user 2026-11-22 09:20 to 09:27; APPROVED 09:27; target 3.2.3, built straight after 9as 3.2.2; written for Haiku)

**User:** record games with real people in the background, with every player's cards, so Opus can study how people play and which decisions affect the table, and tune the computers (9at). Any game with people counts, even with computer players mixed in.

### 9au.1 What is recorded, and when
1. **Switch:** "Record games for AI tuning" in Settings (beside the sound settings), **off by default**, saved on the phone. Short note under it: "Saves every move and every hand, with names hidden, so the computer players can be tuned. Stays on this phone until you share it."
2. **Which games:** any game with **at least two people** (computer seats allowed), in every mode: Online, Nearby, and pass-and-play on one phone. Single player (one person) is not recorded.
3. **Full or partial:**
   - **Full** (every hand) on the phone that runs the session: the host in Online and Nearby, and the phone in pass-and-play.
   - **Partial** when this phone joined someone else's game: only what this phone received (the redacted session: own hand, public log). Marked `"view": "seat"` so the analysis knows.
4. **Nothing changes in play.** Computer players never read recordings. The recording is kept in memory during the game and **written to storage only when the game ends** (or when it is left or abandoned: then saved as `"ended": false`), so nobody can open it mid-game to see hands.
5. **Lobby notice:** while the switch is on and this phone hosts, the lobby shows a small chip "Recorded (anonymous)" to every phone. Send it with the lobby settings the same way as the joker rule; bump `LOBBY_PROTOCOL` to 15 with a comment, and older guests just don't show the chip. Pass-and-play shows the same chip on its lobby.

### 9au.2 What a recording holds (`src/session/recording.ts`, new, pure)
One JSON object per game:
```
{ format: 1, app: "3.2.3", view: "full" | "seat", ended: boolean,
  mode: "online" | "nearby" | "local", recordedAt: ISO date,
  seats: [{ seat: "P1", kind: "person" | "computer", level?, personality?, me?: true }],   // order = table order; names replaced by P1..Pn; me = the recording phone's player
  rules: { jokerRuleEnabled, jokerTotal, target, ... the game options },
  log: [ { at: ms since game start, entry: LogEntry with player ids mapped to P1..Pn } ],
  hands: [ { at, round, trick, reason: "dealt" | "swapped" | "reshuffled" | "trickStart" | "taken" | "pickedUp", hands: { P1: ["AS","10H",...], ... }, hidden?: { ... hidden decks ... } } ] }
```
- `hands` snapshots (full view only): after the deal is complete, after the swap, after a deal-again, at the start of every trick, after cards are taken, after a waste-pile pick-up. Cards as their existing ids.
- Map **every** player id, name and profile name to P1..Pn (also inside log entries and typed messages; typed message text is **dropped**: replace with `"[message]"`). No voice, no names, no profile data.
- Times: `at` from the phone's clock at the moment the entry is applied (gives thinking time per move).
- Size target: under 100 KB per game. Measure one 8-player 10-round game in the build notes.

### 9au.3 Where it hooks in
1. `src/ui/recorder.ts` (new): `startRecording(session, info)`, `recordStep(session, newEntries)`, `finishRecording(session, ended)`. Called from the same place the phone applies session actions: the host's apply path in network games, the pass-and-play apply path, and (partial view) the guest's update path when the redacted session arrives. Only when the switch is on and the game has two or more people.
2. Storage: **IndexedDB** (the app's other storage is `localStorage`, which is too small): database `pubby-recordings`, one store, key = game id. Keep the newest **200** games or **20 MB**, whichever comes first; drop the oldest. If IndexedDB fails, show nothing and carry on (the game never breaks because of recording).
   - **Keep across updates (user 09:29):** recordings live in IndexedDB, which app updates (new service worker, new files) never touch, the same as profiles. When the switch is turned on, call `navigator.storage.persist()` once so the browser does not clear the site's storage when the phone is low on space; show "Protected from automatic clean-up" or "Not protected: share often" under the switch from the answer. Each recording carries the app version (`app`) and `format`, so recordings from older versions stay readable; a later format change must still read format 1.
   - Clearing the browser's site data for Pubby, or uninstalling the home-screen app, deletes them: the note under the switch says so.
3. **Past games → "AI recordings"** row: "12 games recorded (1.3 MB)", buttons **Share recordings** and **Delete recordings** (two-tap confirm). Share makes a plain `pubby-recordings-YYYY-MM-DD.json` file (not gzip: plain JSON uploads to a Claude chat without trouble), using the existing `shareCsv` path (`history.ts`) with MIME `application/json`; the file holds `{ format: 1, games: [ ... ] }`. If it would be over 10 MB, split it into parts (`…-part1.json`, `…-part2.json`), each under 10 MB, shared together. Also show **Last shared: 3 Dec (12 games)** under the buttons.
4. After a successful share, ask "Delete the shared recordings from this phone?" (Keep / Delete).

### 9au.4 A checker for Opus (`testbed/recordings_check.ts`, `npm run recordings -- <file>`)
Reads a shared file and, for each full-view game: replays the log through the session engine from the first `hands` snapshot and confirms every later snapshot and every played card match (prints "game 3: OK, 9 rounds, 142 tricks" or the first mismatch). Prints totals: games, people seats, computer seats, rounds, tricks, average size. This proves the recordings are complete enough to study. (Opus writes the analysis itself later, when real files arrive.)

### 9au.5 Tests and checks
- Unit tests `tests/session/recording.test.ts`: ids and names mapped everywhere (no real name or profile name anywhere in the JSON: search the string), message text dropped, snapshots at each reason, partial view has no other hands, single-player games are not recorded, size of a long game under 100 KB.
- A browser check (`testbed/record_check.py`): switch on, play a pass-and-play game with 2 people and 1 computer to the end with the bot, share the file (intercept the download), run `recordings_check.ts` on it: OK. Switch off: nothing stored.
- `online_check.py`: the host records full, the guest records seat view; the chip shows on both; older-protocol guests still join.
- Version **3.2.3**. Update the five MD files; `PROJECT.md` gets a short "Recording games for AI tuning" section (what, when, privacy, off by default).

### 9au.6 Phone checklist (added to 9at.6)
1. Settings: the switch is there and off. Turn it on.
2. Host an Online or Nearby game with a friend (computers allowed): the lobby shows "Recorded (anonymous)" on both phones.
3. Finish the game. Past games → AI recordings shows 1 game. Share recordings: a `.json` file is offered to share; save it to Files or Drive and upload it in a chat with Opus.
7. Under the switch: "Protected from automatic clean-up" (or "Not protected: share often").
8. Update the app (or reload after a new version): the recording count is unchanged.
4. Single player against computers only: not recorded (the count stays the same).
5. Leave a game half way: it is saved as unfinished (count goes up).
6. Turn the switch off: the next game is not recorded and there is no chip.
