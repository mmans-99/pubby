# TODO — Pubby

Status key: `[ ]` not started, `[~]` in progress, `[x]` done, `[!]` blocked on a decision.

## Phase 0 — Planning

- [x] Write the five MD files (`CLAUDE.md`, `PROJECT.md`, `CODE.md`, `TODO.md`, `DEVLOG.md`)
- [x] User answers the open questions (none remaining; local profiles for v1)
- [x] User picks the stack: Svelte + Vite + TypeScript (`CODE.md` section 3); changed 2026-11-07 to plain TypeScript with esbuild
- [x] User picks the multiplayer path: B, WebRTC with QR handshake, phones only (2026-11-07, `CODE.md` section 4)
- [x] User picks the missing-suit mini-game: Reaction Tap (`PROJECT.md` section 5)
- [x] User approves the full plan in writing
- [x] Create the GitHub repo (`mmans-99/pubby`) and make the first commit and push

## Phase 1 — Rules engine and session layer (no UI)

- [x] **Testbed page** (`testbed/index.html`, `CODE.md` section 8a): deal, reshuffle vote, swap, missing suits, Reaction Tap result, winner picks leader, tricks, slaps, jokers, final two, scoring across rounds. Published as a private link.
- [x] User play-tests the rules built so far (round start, tricks, slaps, jokers, final two)
- [x] **Session layer** (`src/session/`, `CODE.md` section 9b) ties rounds, votes, pause, results, target score, Ultimate Round and the event log together
- [~] User play-tests the session layer in the testbed (committed in `78962b7`)
- [x] User answers the four new open questions (all as proposed)
- [x] Target vote also before round 1 starts; hidden once a target or the Ultimate Round is agreed
- [x] Take-cards request (`PROJECT.md` section 4.2): rules, session layer, player views, tests, testbed

- [x] Scaffold Svelte + Vite + TypeScript project (placeholder screen only); replaced by the plain TypeScript build in Phase 2
- [x] Define the game state and action types (`src/session/types.ts`)
- [x] Deck creation (one 52-card deck, Ace high), joker count, and hidden decks by player count
- [x] Hidden decks dealt first, automatically in the background; dealer deals only to players
- [x] Test that player views never include hidden decks or other hands (`playerView`)
- [x] `voteResolved` event with `decidedBy` (majority or host) for the result pop-up
- [x] Round-1 host shuffle/deal and host lead, later-round loser shuffle/deal, winner chooses leader
- [x] Full fresh deck every round; hidden decks every round (2 and 3 players)
- [x] Trick play: follow suit, slap, trick resolution, leading (next highest if the top card's player is out)
- [x] Going out, finishing order, round end and loser
- [x] Missing-suit declaration and Reaction Tap result (slowest leads, false start slowest, ties replay)
- [x] Final-two rule (all game sizes): higher last card picks up the waste pile or forfeits; lower card, joker or slap wins; forfeit stays available after a pick-up
- [x] Joker rule: own turn even when able to follow, joker leads, final-two joker cases (2026-11-07: joker last card and shared second-last place removed; see below)
- [x] Reshuffle vote (any player can call; majority; before every round; once per round; locked once the round begins)
- [x] Hidden swap (2 and 3 players, every round, choose up to 4 cards or none, given cards leave the round)
- [x] Reshuffle vote wired into the game flow (dealer deals again; the round then carries on)
- [x] Joker rule: on by default, host can turn off at setup; total jokers shown at game start (`gameStarted` event)
- [x] Dealing: auto deal (first-name tap, clockwise, step by step for the animation, dealer can switch to manual) and manual deal, switchable at any time
- [x] Voting: majority rule, majority of no fails, host decides on a tie or too few votes (used by reshuffle, target, and Ultimate)
- [x] Host pause and resume; player pause requests approved by host; optional host time limit (default none)
- [x] Forfeit scores last place
- [x] Shared second-last place scoring (final two both out on jokers). No longer reachable since 2026-11-07; kept for old saved games
- [x] Event log (slaps, reaction times, forfeits, jokers, reshuffle votes) for trivia and the game record
- [x] Game record built when the session ends (`buildGameRecord`); saved to phone storage in Phase 2 slice 5
- [x] Profile history: per-profile totals updated once per game at session end (`addGameToProfiles`)
- [x] Stats export: session and profile CSV (`sessionCsv`, `profileCsv`); share buttons added in Phase 2 slice 5
- [x] Scoring tables for 2 to 8 players
- [x] Target score vote; reaching the target starts an Ultimate Round vote
- [x] Ultimate Round (any player can trigger from a results screen; majority vote; outside the score; Ultimate Winner and Loser labels outrank scores; both Ultimate Loser if the final two share second-last on jokers)
- [x] Results screen trivia from the event log (`computeTrivia`)
- [~] Unit tests for every rule above (118 passing: cards, deal, scoring, voting, round start, trick play, final two, session flow, votes, pause, results, Ultimate Round, player views, take-cards requests, trivia, game record, profiles, CSV, saved games storage)
- [ ] Run `npm install` on a machine with network access and confirm `npm run build` (only esbuild, tsx and TypeScript are needed now)

## Phase 2 — Pass-and-play UI (one device, offline)

Built in slices; each slice gets a test link and a checklist.

- [x] Switch the UI to plain TypeScript (no Svelte): `build.mjs` with esbuild, one-file `dist/index.html`
- [x] **Slice 1: lobby and setup** (tested by the user on their phone, committed)
- [x] Home screen: new game, carry on game, profiles
- [x] Profile setup (saved on the phone) and per-session names
- [x] Lobby: 2 to 8 players, seat order, host choice, joker rule toggle, pause time limit
- [x] Game saved on the phone, so closing the page doesn't lose it
- [x] Hot-seat hand screen (pass-the-phone screen, hide cards between players)
- [x] Quick rules: button on every screen (content from `src/content/quick-rules.md`)
- [x] **Slice 2: table and play** (tested by the user, committed)
- [x] SLAP! pop-up closes itself after 3 seconds, no emoji or catch-phrase on it; reactions bar (😂 and catch-phrases that float up and fade) after the slap
- [x] Reactions drawer: 😂 button slides it open any time, stays until put away; SLAP! stays up 4 seconds
- [x] Dealing screen: auto deal with animation (tap first name, clockwise), manual deal taps, switch any time, deal the rest now
- [x] Table: seat strip with card counts, turn highlight and place badges; the felt with the current trick, led suit, waste pile, last trick
- [x] Hand: legal cards lit, tap a card then Play; jokers playable on your turn
- [x] Final two: pick up the waste pile or forfeit; forfeit stays available after a pick-up
- [x] Winner picks who leads (round 2 on)
- [x] Basic results screen (places, points, totals, "X is the winner"), next round, end game, game over standings
- [x] Stand-ins until slice 3: host starts the round (no reshuffle vote), everyone keeps their hand (no swap), random pick (no Reaction Tap)
- [x] **Slice 3: round start** (approved by the user, committed)
- [x] Reshuffle vote: any player calls it, pass the phone to vote in secret with your hand shown, host can count early, host decides with no majority, result pop-up
- [x] Hidden swap (2 and 3 players): pick up to 4 cards or keep, see new cards marked
- [x] Reaction Tap: red then green pad, times in ms, false starts, tie replays, slowest leads
- [x] Slice 2 stand-ins removed
- [x] **Slice 4: between tricks and rounds** (tested by the user, committed)
  - [x] Results screen: places, points, totals, trivia, per-player slapped by most / slapped most, ready up, host moves on
  - [x] Target score vote (before round 1 and on the results screen); target shown in the game bar
  - [x] Ultimate Round vote (called by any player, or started by reaching the target); Ultimate Round flow; game over with titles
  - [x] Take-cards request: ask, answer, withdraw, private notes, "Cards taken!" pop-up
  - [x] Pause: host pause, player requests (approve / say no), pause screen, optional time limit with countdown
- [x] **Rule changes 2026-11-07** (tested by the user, committed)
  - [x] Final two: no jokers while the other player is on their last normal card
  - [x] Nobody holds only jokers: last normal card throws away the jokers left (also on pick-up); joker-as-last-card and shared second-last rules removed
  - [x] Manual deal: never two cards in a row to the same player (auto deal skips them too after a switch)
  - [x] Take-cards: only before a trick, one request at a time, several askers -> the asked player chooses; "Someone wants to take cards" on the hand-off screen
  - [x] Quick rules updated
  - [x] Deal starts in manual; even manual deal (greyed out until everyone has a card)
  - [x] More catch-phrases ("Hurry up!!", "Slap him!!" and more); slimmer reactions bar
- [x] **Slice 5: saved games and profile history** (tested by the user, committed 2026-11-07)
  - [x] Save the game record and profile history on the phone when a game ends (`buildGameRecord`, `addGameToProfiles`; Phase 1 built them)
  - [x] Game over: "Saved on this phone" note (which profiles got the game) and "Share game stats (CSV)"
  - [x] Past games screen (home): every finished game, newest first, standings, share, delete (two taps)
  - [x] Profile details (tap a profile): overall totals, slapped by most / slapped most, "Share profile stats (CSV)"
  - [x] Share: phone share sheet with a .csv file; if the phone can't, a sheet with the CSV text, Copy and Download
  - [x] Final two: jokers always allowed ("no jokers against a last card" block dropped, user 2026-11-07); "same trick" wording (pop-up, note, "Play any card" button); "Missed round!" pop-up when both play jokers
  - [x] Rule batch (user, late afternoon): 2-player games ask instead of voting (both must agree); target minimum = highest score; draw at the end → Ultimate vote, "Coward!", second chance, shared scores; joker lead "same trick" wording in all sizes; final-two joker warning; hidden-deck notes (round 1 banner, setup, quick rules)
  - [x] Automated playthrough script (`testbed/playthrough.py`, `testbed/bot.js`): full games at 2, 3, 5 and 8 players through the real screens
- [x] Table view and turn indicator
- [x] SLAP! pop-up, emoji bar, and catch-phrases (content in `src/content/catch-phrases.md`)
- [x] Missing-suit prompt and mini-game
- [x] Reshuffle vote and hidden-swap screens (phone layout); hidden decks never drawn, only the "Swap cards" option
- [x] Vote result pop-up: "Majority says… YES/NO" or "Host says… YES/NO", naming what was decided
- [x] Pause overlay for all players, and pause-request button for non-host players (slice 4)
- [x] Take-cards request: button, request prompt for the asked player, "cards taken" pop-up (slice 4)
- [x] Reaction Tap mini-game screen (chosen; slowest reactor leads, ties replay)
- [x] Auto-deal animation with switch-to-manual control; manual deal taps
- [x] Joker count banner at game start; host setup toggle for the joker rule
- [x] Results screen after every round: scores, trivia, per-player "slapped by most" and "slapped most", no timer, ready-up for players, host moves on (slice 4)
- [x] Target score vote and Ultimate Round vote on the results screen (slice 4)
- [x] Slap pop-up: big SLAP!, who slapped who underneath in a smaller font, 😂 spam and catch-phrases, including "You got slapped by a kiiid"
- [x] Going-out pop-up with the place, place badge next to the name, one last-two pop-up (second last + the loser), results headline "X is the winner"
- [x] Ultimate Round button on the results screen and majority vote UI (slice 4)
- [x] Round end, scoreboard, and vote screens (slice 4)
- [~] Playtest at 2, 3, 5, and 8 players (automated runs pass; user's own playtest still to do)

## Phase 3 — Offline PWA (current)

- [x] 3.6.0 smarter endgame computers (CODE.md 9ay D, E, G, H; arena in DEVLOG 2026-11-26): built, tested and **pushed to main** (9910a61) on the user's "push". Phone checklist (9ay.J) still to run. Known miss: Normal 0.013 to 0.025 behind 3.5.0 in the arena. Browser check `react_check.py` fails on origin/main too.

- [x] Manifest and icons (`src/pwa/`; original Pubby icon, maskable)
- [x] Service worker caches the app (versioned cache, silent update on next open, old caches deleted)
- [x] Build writes `dist/` with `index.html`, `sw.js`, manifest and icons
- [x] GitHub Pages workflow (`.github/workflows/pages.yml`)
- [x] Automated offline check (`testbed/offline_check.py`: 20 of 20)
- [x] User turns on GitHub Pages (Settings > Pages > Source: GitHub Actions)
- [x] Commit and push (user approved 17:13; the private test link blocks service workers, so Pages is the test build)
- [x] Version number on the home screen and quick rules (v1.0; bump rule in `CLAUDE.md` rule 8)
- [x] No pinch zoom, no double-tap zoom, no pull-to-refresh
- [x] Push v1.0 (user asked for it at 17:40)
- [x] Back gesture: one screen back, nothing during a game, "Exit Pubby?" on the main menu (v1.1, `testbed/back_check.py` 10 of 10)
- [x] Push v1.1 (user asked 17:55)
- [x] Fix: back still closed the installed app (v1.2; guards only added inside a tap; `back_check.py` 14 of 14)
- [x] Push v1.2 (user approved 18:10)
- [~] Confirmed working with no network (automated check passes; user's own test on the phone still to do)

## Phase 4 — Multiplayer over local network (WebRTC, phones only) (slice 4 waits until Phase 4b is done)

- [x] Choose transport: B, WebRTC with QR handshake, no server (`CODE.md` section 4)
- [x] User approves the Phase 4 plan (`CODE.md` section 4a, 20:39)
- [x] User answers the multiplayer open questions (2026-11-07, `PROJECT.md` section 12)
- [x] **Slice 0: connection test** (go / no-go; screen removed in 2.2): version 1.3; user's test passed on a hotspot (Android + Android, Android + iPhone, mobile data on and off), 2026-11-07 22:18. Home Wi-Fi not tried yet.
- [x] **Version 1.4:** Pubby's own QR reader (iPhones scan in Pubby and can host), join link fixed when Pubby is already open, Exit Pubby button. Pushed 22:44; connection test passed again on a hotspot (23:06)
- [~] **Version 1.5:** stop pinch zoom slipping through in Samsung Internet. Pushed; user to test on the Samsung phone
- [x] **Slice 1: network lobby** (version 2.1, built 2026-11-08, `CODE.md` 9i; pushed; user tested 2.2 on phones: "Test is fine", 15:12)
  - [x] "Multiplayer" on the main menu; one-phone game renamed "New game · one phone"
  - [x] Host or Join; "Who's on this phone?" (profile or new name)
  - [x] Add player: code 1 as a `#lobby=` link QR, scan code 2, connect; one at a time; Try again / Cancel
  - [x] Every phone sees the same seats and settings (Host / You tags); names for this game set on each phone
  - [x] Host: seat order, remove (asks first), joker rule, pause limit, Start (2+ players, no duplicate names)
  - [x] No late joining; different Pubby versions refused; lobby and connection-test codes kept apart
  - [x] Keep-alive pings; a silent phone (20 s) loses its seat; Leave / Close ask first; back gesture handled
  - [x] Start: every phone shows "All set" with the same list (deal is slice 2); host can go back to the lobby
  - [x] Checks: `tests/net/lobby.test.ts` (9), `testbed/lobby_check.py` 50 of 50
  - [x] Commit and push v2.1 as the GitHub Pages test build (user approved 13:16)
  - [x] User tests on phones (user 15:12: "Test is fine")
  - [x] User confirmed the 20 s quiet-phone rule (13:30)
- [x] **Version 2.2** (user 13:30, from testing 2.1; pushed 14:16; tested by the user, 15:12)
  - [x] A profile in the saved game can't be deleted; a missing one turns Carry on off and says why
  - [x] Connection test removed (button, screen, `#join=` links, `net_check.py`); its checks moved to `lobby_check.py` (67 of 67)
  - [x] Commit and push v2.2 as the GitHub Pages test build (user approved 14:16)
  - [x] User tests v2.2 on phones ("Test is fine", 15:12)
- [~] **Slice 2: play over the network** (version 2.3, user 15:12 "Build slice 2"; built, `CODE.md` 9j; pushed 16:14 as the GitHub Pages test build; waiting for the user's phone test)
  - [x] Host runs the game; each other phone gets its own copy with every other hand, the deck, the waste pile and the hidden decks blank (`src/net/netgame.ts`)
  - [x] Moves from a phone only for its own player; refused moves come back with the reason
  - [x] Long messages sent in parts; the log sent in parts after the first message
  - [x] Start begins the game on every phone; "Back to the lobby" removed
  - [x] Dealing from the dealer's phone only (auto deal driven by the host's phone); others watch with the flying cards and sounds
  - [x] Play on your own phone: legal cards lit, glowing seat for whoever acts, "X's turn"; slaps, final two, HAHAHA!, pop-ups, animations and sounds on every phone
  - [x] Hidden swap, Reaction Tap and answering votes on each phone at once (screens reused from pass-and-play)
  - [x] Before the round: your own cards; host starts the round. Results: podium; host Next round / End the game. Game over on every phone
  - [x] Game saved on every phone at the end, to that phone's own profile only; a network game never replaces a saved one-phone game
  - [x] Menu: host Close the game (every phone), others Leave the game; a lost or leaving phone shown on every phone
  - [x] Checks: `tests/net/netgame.test.ts` (6), unit tests 147; `testbed/netgame_check.py` (2, 3, 5 players, leaving, closing, one-phone game kept); `lobby_check.py` updated for the new Start
  - [x] Commit and push v2.3 as the GitHub Pages test build (user approved 16:14)
  - [x] User tests v2.3 on phones (feedback built into 2.4)
- [x] **Version 2.4: table and fixes from the v2.3 test** (user 16:38 and 17:55; mockup https://claude.ai/artifact/RBHyfJN8dkByCmMG9aCe6B approved 18:43 "Looks good"; built, `CODE.md` 9k; pushed 19:22 as the GitHub Pages test build; tested by the user on phones 2026-11-12: "it was fine")
  - [x] Fix: no shuffle animation at the start of a network game (first screen drawn before the shuffle starts)
  - [x] Players around an oval table, you at the bottom (one-phone games too: whoever holds the phone), others clockwise; played cards in front of each player, waste pile in the middle, glowing seat for whose turn; deal and end-of-trick animations to the seats
  - [x] Reactions (emoji and catch-phrases) sent to every phone, floating from the sender's seat with their name; shown from the start of the game to the end only
  - [x] "Host is deciding / setting up" line on other phones wherever the host makes a decision (lobby: adding a player, settings, seat order, starting; game: starting the round, next round or end, no-majority votes, removing a player)
- [~] **Slice 3: votes, take-cards, pause, ready-up on every phone** (plan approved and built 2026-11-12, `CODE.md` 9l; version 2.5; **built, not pushed: waiting for the user's approval to push and their phone test**)
  - [x] Host clock for pauses: host stamps `at`, `hostNow` in game messages, countdown with the clock offset, only the host ticks; `LOBBY_PROTOCOL` 4
  - [x] Open live votes: ballot chips on every phone; host "Count now" (2 players: "Stop waiting")
  - [x] Call votes from your own phone: Deal again? before the round, Propose target (round 1 and results), Ultimate on results
  - [x] Ready-up: "I'm ready" on each phone, ready row on every phone, "N of M ready" on the host's
  - [x] Take-cards: public in network games (redaction and events), ask / answer / withdraw on own phone, status line on other phones, leader's Play off with the reason, notes
  - [x] Pause: host pauses directly, others ask; banner on the host only; pause screen on every phone, Resume and limits host only; Reaction Tap reset on pause
  - [x] Quick rules, back gesture, comments and `PROJECT.md` 12 "not yet" lines
  - [x] Checks: unit tests, `netgame_check.py` additions, all other checks still pass
  - [ ] User approves pushing v2.5 as the GitHub Pages test build, then tests it with the `CODE.md` 9l checklist (checks pass: `testbed/netvotes_check.py` 30 of 30, `netgame_check.py` 94 of 94, `lobby_check.py` 67 of 67)
- [ ] **Slice 4: drops, rejoining, screen kept awake**
- [x] QR code: host display and camera scanner (bundled maker; Android built-in reader; Camera app join link)
- [x] Bundled QR reader so an iPhone can scan in Pubby and host (v1.4, user asked 22:23)
- [~] Host session (slice 2), join flow (lobby done in slice 1), and reconnection (slice 4)
- [x] Per-player private views (hidden hands never leave the host's phone; slice 2)
- [x] Reactions sent to every phone, showing who sent them and floating in from the sender's side of the table (2.4)
- [ ] Multiplayer playtest with 2 to 8 devices

## Phase 4b — Single player with computer players (current; plan approved 2026-11-12, `PROJECT.md` 12c, build guide `CODE.md` 9m)

Built before network slice 4 (user 2026-11-12). One slice at a time; each needs checks, a test build and the user's "push".

- [x] User answers the single-player questions and approves the plan (2026-11-12 17:15)
- [x] **Slice A: AI brain and arena** (`CODE.md` 9m.1 to 9m.4, 9m.9). Built and pushed 2026-11-12 as version 2.6.0; checks pass
  - [x] `computer` flag on players; `vsComputer` on game records (9m.2)
  - [x] `src/ai/`: persona, names, seen, memory, eval, moves, decide, react
  - [x] Tests: imports, seen (public log), fair play, memory, eval, moves, decide (plus names and react)
  - [x] `testbed/ai_arena.ts` and its pass bars (all pass; numbers in `CODE.md` 9m.9)
  - [ ] Phone check: nothing to play yet (rule 5); the arena numbers are the check for this slice
- [~] **Slice B: single player on the phone, Normal only** (9m.5 to 9m.8; built as version 2.7.0 on 2026-11-12, pushed as the GitHub Pages test build on 2026-11-12 at the user's request; phone test still to do)
  - [x] Bot driver `src/ui/bots.ts` (one move at a time, "thinking…" on the seat, reactions, memory rebuilt on Carry on); `thinking.ts`
  - [x] Own-seat screens for single player (`ownSeat`, `runsSession`, `isHostSeat` in `game.ts`; network screens reused)
  - [x] Setup screen "Play against the computer" (`solosetup.ts`): you, 1 to 7 computer players, Normal level, speed, reactions, jokers, pause limit
  - [x] Vs-computer stats kept apart (`pubby.profiles.vsComputer`); profile details and CSV show a "Vs computer" block; past games tag
  - [x] Checks: `npm test` 203 of 203, `testbed/solo_check.py` 18 of 18, and every existing browser check passes (see DEVLOG)
  - [x] User's phone test (checklist in `CODE.md` 9m.9): passed (user, 2026-11-15)
- [~] **Slice C: Easy, Mixed levels, personalities, names (many cultures, editable), reactions (on by default), speed** (built as 2.9.0 and pushed as the test build; phone check still to do, `CODE.md` 9m.9)
  - [x] Setup screen: All Easy, All Normal, Mixed; each computer player's own level chip (Easy or Normal); Hard not offered until slice D
  - [x] Names: each computer player's name editable on setup, checked for clashes (`botNamesProblem`), "New names", names re-rolled when a clashing profile is chosen
  - [x] Computer icon before the name at the table
  - [x] Reactions switch and speed checked in the browser (they were added in slice B)
  - [x] Personalities, Easy forgetting and slips (built in slice A); arena: Normal beats Easy (bar 0.15, measured 0.536)
  - [x] Checks: `npm test` 207 of 207; `solo_check.py --slice-c` 14 of 14; `solo_check.py` 18 of 18; `back_check.py` 14 of 14; `offline_check.py` 20 of 20
  - [x] User's phone check (`CODE.md` 9m.9, slice C checklist: All Easy and All Normal games, reactions not spammy, speeds): passed (user, 2026-11-15)
- [x] **Slice D: Hard** (sampling and search). Pushed to main as 2.13.0 on 2026-11-13 (commit b878519). All arena bars pass (Hard beats Normal by 0.242 over 2000 games); unit tests 219 of 219; browser check `solo_check.py --slice-d` (see DEVLOG). Waiting for the user's phone test after "push" (`CODE.md` 9m.9).
  - [x] D2.1 Score card quality at the cut-off (`handDanger`, `SEARCH_WEIGHTS`)
  - [x] D2.2 Imagined opponents play like Normal (`_rolloutCard`)
  - [x] D2.3 Search as a second opinion (`searchScores`, `HARD_TUNING.switchMargin` = 0.3)
  - [x] D2.4 Longer look-ahead / more samples: not needed (gap over 0.2)
  - [x] Full `--bars` (all pass), checks, version 2.13.0
  - [x] `solo_check.py --slice-d` 11 of 11; `--slice-c` 14 of 14; `back_check.py` 14 of 14; `offline_check.py` 20 of 20
  - [x] User's phone test (`CODE.md` 9m.9, slice D checklist): passed (user, 2026-11-15)
- [x] **Version 2.14:** antagonising reactions and 6 s lead pop-up (pushed 2026-11-13 as a test build; phone test to do)
- [x] **Version 2.15** (plan `CODE.md` 9n to 9p, approved 2026-11-13; built locally 2026-11-13, not committed or pushed)
  - [x] 9o.1 Fake clock in browser checks (solo, drawer, playthrough; lobby, netgame, netvotes stay on real time)
  - [x] 9o.2 Stuck-game check (solo and playthrough: 30 s without a new log event fails with a dump)
  - [x] 9o.3 Shorter browser games (slice C and D one round; slice D one Mixed game)
  - [x] 9o.4 "Which checks when" rule in `CODE.md` 8
  - [x] 9o.5 Arena on both cores (`--workers`, same results as one worker; `--bars` 460 s with 2 workers)
  - [x] 9o.6 All Easy stall: the test bot never answered take-cards requests on the person's seat (test script, not app); fixed in `testbed/bot.js`
  - [x] 9p Secret missing suits (session, pop-up, computer memory, tests)
  - [x] 9n.1 Checks all pass; pushed as d14b4a1; user's phone test passed (2026-11-13)
- [~] **Version 2.16:** computer players react more (rates, going out always, round-end triggers, 2.5 s gap, three per event); built locally, checks pass; waiting for the user's phone test and "push"
- [x] **Faster checks, part 2** (plan `CODE.md` 9q, approved 2026-11-13; pushed 2026-11-13, test-only)
  - [x] 9q.1 `testbed/run_checks.py`: run only the checks for what changed
  - [x] 9q.2 netgame: 3-player game 1 round
  - [x] 9q.3 Shorter real sleeps in fast mode (keep only if faster)
  - [x] 9q.4 Full run once, times in the DEVLOG, then "push"
- [ ] **Slice E: people and computer players on one phone**
- [ ] **Slice F: computer players in network games** (now Phase 4f, version 2.26, `CODE.md` 9u Part C)
- [ ] **Slice G: tuning from the user's games**

## Phase 4c — Online play: rooms over the internet (plan written 2026-11-13, `PROJECT.md` 12d, build guide `CODE.md` 9r; O1 deployed, O2 built as 2.18.0 not pushed)

Order against Phase 4b slice E is the user's call. One slice at a time; each needs checks, a test build and the user's "push".

- [x] Plan written and pushed (docs only, 2026-11-13)
- [x] User confirms the four defaults (`PROJECT.md` 12d): keep Nearby, room list, 4-digit passcode, Cloudflare (agreed 2026-11-13)
- [x] User's one-time Cloudflare setup: account, workers.dev name, Account ID, API token, two GitHub secrets (`CODE.md` 9r.4): done (user, 2026-11-13 and checked 2026-11-15)
- [x] **Slice O1: the server** (version 2.17.1; pushed 2.17.0, fixed in 2.17.1, deploy green; `/health` checked by the user 2026-11-15; `CODE.md` 9r.8)
  - [x] `src/net/relayproto.ts` + tests
  - [x] `RoomCore`, `DirectoryCore`, ids, api checks + tests (`tests/server/`)
  - [x] Cloudflare wrappers, `wrangler.toml`, `server/package.json`, `server/tsconfig.json` (bundled with esbuild; not type checked here, CI does it)
  - [x] `testbed/relay_server.ts` + its test (`tests/server/relay_server.test.ts`)
  - [x] `.github/workflows/server.yml` written
  - [x] User's Cloudflare setup (`CODE.md` 9r.4), then push, then the deploy works and `/health` opens on the user's phone (user, 2026-11-15)
  - [x] Free plan: open-WebSocket limit checked and written in 9r.1 (no published cap; still to check on the dashboard after the first deploy)
- [~] **Slice O2: online rooms in the app** (version 2.18.0; on main; `CODE.md` 9r.8)
  - [x] `Link` interface and `chunk.ts`; Nearby checks unchanged (lobby 67/67, netgame 94/94, votes 30/30)
  - [x] `server.ts`, `online.ts` (createRoom, joinRoom, watchRooms, HostRoom, OnlineLink)
  - [x] Screens: Online/Nearby, room form, room list, passcode, Share invite, `#room=` links
  - [x] `testbed/online_check.py` (37/37 against the local relay), `run_checks.py` row
  - [x] Real online test against the deployed server (the server accepts the GitHub Pages origin): passed (user, 2026-11-15). Local `online_check.py` 37 of 37 (relay-stop checks now expect 'Reconnecting…'; the 10-minute end runs with `--long-away`)
  - [x] User's phone test on two different networks (9r.8 checklist): passed (user, 2026-11-15)
- [ ] **Slice O3: rejoin online** (version 2.19; with Nearby slice 4)
- [ ] Slice O4 (game on the server): only if the user asks

## Phase 4d — Everyone at the table before a game starts (plan 2026-11-13, `PROJECT.md` 12e, build guide `CODE.md` 9s; pushed as 2.19.0, f487bd8)

- [x] Plan written (docs only, 2026-11-13)
- [x] User answers the four questions (2026-11-13: arrival at the table; no start without a player who left; "Waiting for" in lobby and after Start; quick rules unchanged)
- [x] Read-first checks in `CODE.md` 9s.0 (card screen is a stage inside the game; reconnect cannot enter a game before start), recorded in 9s
- [x] Build Option A (`CODE.md` 9s.2): ready flag per seat, Start gated, "Waiting for" text on host and joining phones (2.19.0)
- [x] Unit tests: `tests/net/pregame.test.ts` (ready set, waiting text, messages); `tests/net/lobby.test.ts` updated. 293/293 pass
- [x] Browser checks: `lobby_check.py` 67/67, `netgame_check.py` 94/94, `online_check.py` 37/37
- [ ] `testbed/pregame_check.py`: not written (the "Waiting for" text lasts only until the joiner's ready message, so it can't be seen in a browser run without a delay hook)
- [ ] Known gap vs `PROJECT.md` 12e: under Option A the cards screen is inside the game, so a slow player's cards screen still does not hold others back (user chose Option A, 2026-11-13)
- [x] Pushed as 2.19.0 (f487bd8), GitHub Pages test build; version told to the user
- [x] User's phone test (2026-11-13 17:10): lobby fine, but after the swap one phone was still on Done while the host played (the known gap). Fixed by Phase 4e

## Phase 4e — Version 2.20: lobby scroll place, cards seen before play, Next round waits for ready (plan 2026-11-13, `PROJECT.md` 12f, build guide `CODE.md` 9t; built and pushed as 2.20.0)

- [x] Cause found and plan written (docs only, 2026-11-13)
- [x] User answered 12f (2026-11-13): host can't skip a slow player; no quick-rules line; Next round waits for everyone ready
- [x] User approves the build
- [x] Part A: `draw()` in `netlobby.ts` keeps the scroll place; `lobby_check.py` scroll checks
- [x] Part B1-B5: session `waitForAll` flag, `handSeen`, phase `cardCheck`, action `seenHand`, view, `PHONE_ACTIONS`, `LOBBY_PROTOCOL` 6, on for Multiplayer and games against the computer
- [x] Part B6: screens (Done sends `seenHand`; "Waiting for X"; screen without marks after a reopen)
- [x] Part B7: computer players press Done
- [x] Part C: `advance` held until all ready (`waitForAll` games); host button "Waiting for X"; End the game not held
- [x] Part B9 and C5: `tests/session/card-check.test.ts`, netgame test, `netgame_check.py` hold check, `solo_check.py`, arena; all existing checks pass
- [x] Version 2.20.0, MD files, DEVLOG; push as the test build when the user says; phone test with the 12f checklist
- [x] Pushed as 2.20.0 (GitHub Pages test build); version told to the user. Tests: 312 unit, all browser checks pass (lobby 70, netgame 97, solo incl. 2-player, arena 2/3/8 players)
- [x] Phone test by the user (checklist in `PROJECT.md` 12f): passed (user, 2026-11-15)

## Phase 4g — Fast forward and skip to end of round when only computer players are left (plan 2026-11-13, `PROJECT.md` 12h, build guide `CODE.md` 9v; 2.27.0 pushed as 469d086)

- [x] Plan written (docs only)
- [x] User answers the five open questions in `PROJECT.md` 12h (recorded 2026-11-13 19:59)
- [x] **2.27.0 (built, not pushed):** `botsOnlyNow` (9v.2) with tests; fast forward (9v.3); skip to end (9v.4); host-only network part and the joiner line (9v.5); unit tests 349 pass; build OK
- [x] Pushed (469d086, user "Push it and commit" 2026-11-13)
- [x] Phone test of 2.27.0 (one-phone game with 3 computer players, you out; then a network game): passed (user, 2026-11-15)

## Phase 4h — Quiet seats (Option C) and a table that fits any screen (plan 2026-11-13 20:16, `PROJECT.md` 12i, build guide `CODE.md` 9w; 2.28.0 pushed as ebb7c74; 2.28.1 keyboard fix pushed; phone test to do)

- [x] Mockup with four options; user chose C
- [x] Plan written for Haiku (docs only)
- [ ] **2.28.0:** `tableBox` (9w.2) and `seatLayout` (9w.3) with tests; Option C seat markup and CSS (9w.1); any screen and landscape (9w.4); hand sizing (9w.5); checks; phone test passed (user, 2026-11-15)

## Phase 4p — Computer players stop leading into a known missing suit (plan 2026-11-15 20:31, `PROJECT.md` 12r, build guide `CODE.md` 9af; BUILT and PUSHED 2.34.3 as effd0fd; phone test pending)

- [x] Problem measured and plan approved (user 2026-11-15)
- [x] Part A `knownSlap` helper; Part B Hard guard; Part C final-two lead; Part D deals keep known missing suits
- [x] Tests (`tests/ai/lead_slap.test.ts`), new regress fixture 2.34.3, `testbed/lead_check.ts` (bar met: 0 for Normal and Hard); arena bars (see DEVLOG)
- [ ] Test build (not possible in this sandbox: esbuild missing) and phone checklist (`CODE.md` 9af.8); push on "push"

## Phase 4q — Forfeit any time in the last two, jokers kept when slapped, tablet layout (plan 2026-11-15 23:00, `PROJECT.md` 12s, build guide `CODE.md` 9ag; target 2.34.5; BUILT, pushed with 4r as 2.34.6, 35db1aa)

- [x] Plan approved (user 2026-11-15 23:00: forfeit any time, every game size, computers unchanged, jokers back on pick-up too)
- [x] Part A: forfeit at any time in the last two (`canForfeit`), quick rules line, bot.js `anyForfeitChance`
- [x] Part B: jokers set aside with the last normal card (`asideJokers`, `settleAsideJokers`), quick rules text
- [x] Part C: tablet layout (hand fits its box, side column width, Play button size, 😂 off the cards, deal buttons whole, side fans inside the table); `testbed/tablet_check.py` (67 of 67)
- [x] Tests (9ag.4), version 2.34.5 (later 2.34.6, see 4r), test build and checklist (9ag.6)
- [ ] Push on "push" (not pushed yet)

## Phase 4r — Last trick before results, Deal again per deal, Ultimate Badboy (plan 2026-11-15 23:12, `PROJECT.md` 12t, build guide `CODE.md` 9ah; target 2.34.6, after Phase 4q; BUILT and PUSHED as 2.34.6, 35db1aa)

- [x] Plan approved (user 2026-11-15 23:12: last trick until tapped; more than one deal again; Badboy after deal and swap, with an epic sound)
- [x] Part D: last trick shown until tapped (UI), bot.js step, check script (`testbed/lasttrick_check.py`, 20 of 20)
- [x] Part E: one reshuffle vote per deal, window opens again after a redeal; quick rules; loop bar for computer players (300 rounds: average 1.00 deals, most 1)
- [x] Part F: "You are the Ultimate Badboy!!" pop-up and fanfare, private, once per deal
- [x] 2026-11-15 23:54 (user, mid-build): "PATHETIC!!!" pop-up on every phone when someone forfeits (capitals); catch-phrases HIGHER!!! and LOWER!!! added; "Slap him!!", "Slap her!!", "Get them!!" and "Pick them up!!" removed
- [x] Tests, version 2.34.6, test build and checklist (9ah.5)
- [x] Pushed as 35db1aa (2.34.6)
- [ ] **Not planned yet:** rejoining a multiplayer game after a drop (Nearby slice 4, Online O3); needs an Opus plan

## Phase 4s — Clearer pop-ups, votes, take-cards and whose turn (plan 2026-11-16 08:17, `PROJECT.md` 12u, build guide `CODE.md` 9ai, mockups https://claude.ai/artifact/2KAaj6Lkc2aCDsM3os6TXo; target 2.36.0; BUILT 2026-11-16 as 2.36.0; first phone test fixes built as `CODE.md` 9aj)

- [x] Plan approved (user 2026-11-16 08:17: "Yes, 1 and 3… the pop ups are now fine… Write up the plan so I can code with haiku")
- [x] Part A: no pop-up timers, tap anywhere to close, no OK buttons where there's no decision (9ai.1)
- [x] Part B: "Amy came 1st!" / "You came 2nd!" instead of "is out" (9ai.2)
- [x] Part C: network games wait while anyone has a pop-up open; flipping hourglass by busy names; protocol 10 (9ai.3)
- [x] Part D: vote alert with Vote now, vote card with one row per player and YES/NO under it, result with who voted what (9ai.4)
- [x] Part E: take-cards: list to pick from, solid private card when asked, solid status cards (9ai.5)
- [x] Part F: whose turn: pulsing gold ring and "Ben's turn" with others faded; your turn: table and hand glow, cards lift, pill, one buzz (9ai.6)
- [x] bot.js closes pop-ups and holds votes and takes; `testbed/popups_check.py`; unit tests 462 of 462; tsc clean; version 2.36.0 (9ai.7)
- [ ] `popups_check.py` vote-card and take-card items: not yet seen in a game (computer players did not reach them; see DEVLOG 2026-11-16 build entry)
- [x] First phone test (user 2026-11-16 09:32): problems found; fixes planned in `CODE.md` 9aj (user chose target option A and hand option 1, 09:47; "write the plan", 09:49)
- [x] 9aj Part A: hand never shows through the take sheet / take card (one layer for the hand) (built 2026-11-16; take sheet not yet seen in a browser game)
- [x] 9aj Part B: Stop fast forward works while pop-ups show (built; not yet seen in a browser game)
- [x] 9aj Part C: tie vote: readable line, "It's a tie · you decide", tie band, clear host buttons (built; tie band not yet seen in a browser game)
- [x] 9aj Part D: your turn: glow under the fan (one or two rows), name pill becomes "Your turn · …", no box (built)
- [x] 9aj Part E: target button in the top bar, solid target sheet, gold target badge on the round button (built; 320 px bar checked)
- [x] 9aj Part F: old checks updated to tap-to-close (`netvotes_check`, `netgame_check` SLAP! counts, `sound_check` fanfare; approved with the plan), new `popups_check` items, full check run (`solo_check` and `lobby_check` failures predate this work; see CODE.md 9aj.8)
- [ ] 9aj phone test: checklist `CODE.md` 9aj.7 items 8 to 12 on the phone (take sheet, Fast forward Stop, tie band are not yet seen in a browser game)
- [ ] Test build approved by user on a phone (9ai.8 + 9aj.7 checklists), then commit and push on "push"
- [ ] Push on "push"

## Phase 4t — Tidy-ups, landscape B and results B (plan 2026-11-16 12:00, `PROJECT.md` 12v, build guide `CODE.md` 9ak, mockups https://claude.ai/artifact/H3ByTnjYM9haJE5sTLJpbY; target 2.37.0)

- [x] Plan approved (user 2026-11-16 12:00: "Landscape b and results b")
- [x] Part A: target sheet no flash, "First to N" chip, menu floats, no star on your pill, D badge one height, plain Cancel, "Zainab •••" (9ak.1; built 2.37.0)
- [x] Part B: Forfeit in the action bar (9ak.2; built 2.37.0)
- [x] Part C: un-ready (session `unready`, protocol 11) (9ak.3; built 2.37.0)
- [x] Part D: results screen B: winner card, tabs, fixed ready panel (9ak.4; built 2.37.0)
- [x] Part E: hold redraws while scrolling (9ak.5; built 2.37.0)
- [x] Part F: landscape B on phones (rail, full-height table, Play bottom right) (9ak.6; built 2.37.0)
- [x] Part G: checks, version 2.37.0, test build, phone checklist 9ak.8 (9ak.7)
- [x] Phone test of 2.37.0 (user 13:15: fixes listed, planned as Phase 4u); pushed 13:18 on "Push it"

## Phase 4v — Stop fast forward on a phone; reactions sheet you can close (plan 2026-11-16 13:55, `PROJECT.md` 12x, build guide `CODE.md` 9am; target 2.37.2; A to C BUILT 14:25, not pushed)

- [x] Part A: no tap blocker while only computer players act (9am.1)
- [x] Part B: reactions sheet and typing bar sit above the 😂 button; solid on the results screen; tap outside closes it (option a) (9am.2)
- [x] Part C: checks: `testbed/ffstop_check.py` (real finger tap) and `testbed/react_check.py`; test build; checklist 9am.4 (9am.3)
- [ ] Phone test of 2.37.2, then approval to commit and push

## Phase 4u — Fixes after the 2.37.0 phone test (plan 2026-11-16 13:15, `PROJECT.md` 12w, build guide `CODE.md` 9al; target 2.37.1)

- [x] Plan written (user 13:15 list; 😂 in the bottom row chosen 13:15)
- [x] Part A: round note floats (9al.1)
- [x] Part B: target sheet: no quick chips, visible − / +, header (9al.2)
- [x] Part C: solid lead notice pop-up (9al.3)
- [x] Part D: "You forfeited" on your own phone (9al.4)
- [x] Part E: 😂 in the bottom row and results footer (9al.5)
- [x] Part F: last two: Forfeit + Play on one line, check (9al.6)
- [x] Part G: checks, `run_checks.py` table, test build, checklist 9al.8 (9al.7)
- [x] Built 2026-11-16 13:45 (Haiku), test build published
- [ ] Phone test of 2.37.1 (13:50: Stop fast forward and the results reactions sheet failed; see Phase 4v)

## Phase 4w — Take-cards on your lead, watching a hand, Keep or Deal again, pop-up gate, missing felt card, online rejoin, removing a player, card table (plan 2026-11-18 11:45, `PROJECT.md` 12y, build guide `CODE.md` 9an, mockups https://claude.ai/artifact/YaDGaLmzRAkyucWD9hiH37; target 2.38.0; approved; Parts A–D built 2026-11-18, code not committed)

- [x] User approves the plan (2026-11-18 11:49)
- [x] User picks the table look: B, stadium felt with a leather rail
- [x] Part A: take-cards by the leader only, confirm step, pop-up on every phone, taker leads (9an.1)
- [x] Part B: computer players ask when stuck and sometimes refuse to annoy (9an.2)
- [x] Part C: watching a hand after you're out (9an.3)
- [x] Part D: Keep my cards / Deal again before the host can start (9an.4)
- [~] Part E: pop-ups hold the game (host-side seq gate) and calm catch-up (9an.5; Opus review E-a to E-g added 2026-11-18)
  - [x] Built 2026-11-18: E-a ack on updates that may open a pop-up, phone answers after drawing; E-b `POPUP_EVENTS` + `makesPopup` with test against `popupsFor`; E-c host waits in `busy.ts` at send time, 8 s guard sends the whole game again; E-d parsers keep `seq`/`ack`; E-e `lastSeq`; E-f calm sounds (last of batch) and 180 ms fade; E-g `pubbyNet.delayMs` on the phone reader
  - [ ] Not built yet: "+1 more" for two pop-ups of the same kind; felt jumps to the current trick without flying missed cards
  - [ ] Browser check (9an.5 item 8, slap held for 3 s with a 400 ms delay): needs a scripted slap scenario; not written yet
  - [ ] `testbed/netvotes_check.py` fails at the take-cards step (Part A rule: asks only by the player about to lead); update that script in Part J
- [~] Part F: felt drawn from the session; seq gap asks for sync (9an.6)
  - [x] Built 2026-11-18: `trickFromPlay` (tested); `absorb` rebuilds the felt from `session.play` when it differs (not while a trick resolves); joining phone asks for a full copy once after a seq gap; `pubbyNet.dropNext` hook
  - [ ] Browser check (drop one update, felt still shows all cards): not written yet
- [x] Part G: rejoin an online game after closing Pubby (host and others) (9an.7; Opus review G-a to G-h added 2026-11-18)
  - [x] Built 2026-11-18: `src/ui/rejoin.ts` (both keys, 10-minute expiry, joiner save throttled to a minute, host saves after every change); Rejoin on a reload (`resumeJoin`); Carry on (`resumeHost`, restore before the room answers, every seat starts away); End it (`endSavedHost`); home card; `pubbyNet.saved()` hook
  - [x] `testbed/online_check.py` phase E "reload": Rejoin on a joining page, then Carry on on the host page; all phones on the same log afterwards (48 of 48, whole check)
  - [x] `testbed/bot.js` taps Keep my cards before Start (9an.4)
  - [ ] Not checked: the 10-minute expiry in the browser (needs a backdated save; optional `--long-away`)
- [x] Part H: host removes a player; cards leave the game (9an.8) (built 2026-11-18, version 2.38.0, not committed; phone test pending)
  - [x] Opus review written 2026-11-18 (9an.8 H-a to H-k): out of `order` at once, `removed`/`gone`, `removeFromPlay` per phase, finishing order and `previous.loser`, seat marked (not deleted) in a started game, host clocks, tests
  - [x] User answered the seven questions in 9an.8 H-q (2026-11-18 13:18: all as suggested, both hints)
  - [x] Host UI built 2026-11-18: `src/ui/removesheet.ts` (pick view with status line, then the confirm view with the 9an.8 wording), connection notice rewritten in `netscreens.ts` (away notice with Remove, 2-minute "has been away" hint, lost-connection notice, 90 s "hasn't moved" hint for a person's turn, joining phones see "waiting for the host"); the old "Rejoining comes in a later update" text dropped; removed seats skipped
  - [ ] Not checked yet: the phone test (9an.12), a browser check of the sheet and hints, the seat-tap entry (optional in 9an.8)
  - [x] Built and tested earlier 2026-11-18, Haiku, not committed: rules (`removeFromPlay`, `removeSeat`, `afterLastTurn`, `TrickState.size`), session (`removePlayer`, `removeFromGame`, `finishRound` order and `previous`, `playersLeft`, `finalStandings` with `gone`), record, AI memory, pop-up, lobby `removed` seat, `hostRemove` and the lobby's removal. Not built yet: the host's seat sheet, the "Remove" band and the 2 min / 90 s hint clocks (9an.8 H-h, UI in `netscreens.ts` and `netlobby.ts`), the connection notice texts (H-i), the phone test and version 2.38.0 (Part J)
- [~] Part I: card table look (9an.9), option B (redone 2026-11-18, Opus, not committed; phone test pending)
  - [x] First try (rail and felt only, no seat re-fit) failed the phone test: fans, names, corner seats, waste pile and last trick cut off by the rounded rail. Reverted
  - [x] Redone: seats placed on the table's real rounded shape (`insideTable`, `fanBox`, `seatLayout` in `table.ts`); fans lie on the rail fully seen (tucked a little only on a table under 190 px high); discs, names, your pill, waste pile and last trick on the felt; corner radius a quarter of the short side (not a full stadium: the corner seats need the room); dark room background (item 1), dark landscape side bar and results footer
  - [x] `seatCollisions` also reports anything outside the table or felt and any fan on the waste pile, last trick or your pill; new test for 2 to 8 players over 18 sizes (360x740 and 740x360 added); 8-player and 7-player side seats moved a little; landscape trick zone starts at 0.3h
  - [x] Browser screenshots for 2 to 8 players at 390x844, 360x740, 844x390; `landscape_check.py` 24/24, `tablet_check.py` 77/77, `lasttrick_check.py` 20/20
  - [ ] Phone test by the user
  - Known trade-off: from 4 players the last-trick cards sit closer (at least 1u apart, was 1.6u up to 5 players), because the stack starts further in from the rounded corner

- [~] Part J: version 2.38.0, checks, test build, phone checklist 9an.12; regenerate the AI regression fixture (moves-2.38.0), the 2.34.5 one fails by design since Part A
  - [x] Version 2.38.0 in `package.json`; `npm run check` clean, `npm test` 560 of 560, `node build.mjs` clean
  - [x] Fixture `tests/ai/fixtures/moves-2.38.0.json` regenerated; 2.34.5's file kept. 463 of 500 recorded decisions differ from 2.34.5, and the same 463 differ on the committed HEAD, so Part H adds none (`Part A` take and ask rules, see DEVLOG). Audited: 7 recorded games, each the same as 2.34.5 up to one first change; 4 are a Normal leader now asking for cards (Part B `chooseTakeAsk`), 3 are an Easy bot's card pick (Easy's 30% ask roll uses the random stream first); the rest is the game going a different way. By design
  - [x] Private test page published (https://claude.ai/artifact/9urVJuerjp4m2XqREoWp78)
  - [ ] Phone checklist 9an.12 by the user, then approval to commit

## Phase 4x — Fixes after the 2.38.0 phone test (plan 2026-11-18 16:24, build guide `CODE.md` 9ao; target 2.38.1; BUILT 2026-11-18 as 2.38.1, not committed; test build https://claude.ai/artifact/DNqXAR77zCPDXsDu2TzerC; phone test pending)
- [x] Part A: green felt background everywhere again (option A); table unchanged
- [x] Part B: no hand on the vote screens while dealing
- [x] Part C: 2.38.1, checks, test build
- [ ] Phone checklist 9ao.4

## Phase 4y — Fixes after watching and computer-player play (plan 2026-11-18 18:22, build guide `CODE.md` 9ap; target 2.38.2; approved 2026-11-18 19:13, for Haiku)
- [x] Part A: watched hand sorted and in the same fan as your own hand (built 2026-11-18, Haiku, not committed)
- [x] Part B: no flash on the watch sheet, the watch ask card, the remove sheet and the take-cards card (`sheetSeen`) (built, not committed)
- [x] Part C: computers ask for cards less (from trick 6, 3 pick-ups, gap of 5 tricks, chance per lead, higher bar) (built, not committed; Hard bar lowered to 0.10, see 9ap.8)
- [x] Part D: computers call Deal again with a rubbish hand, and vote yes more often (built, not committed)
- [~] Part E: 2.38.2, checks done (`npm run check`, `npm test` 571, `netgame_check` 97, arena bars all pass); test build and phone checklist pending
- [ ] Part F: deal stops while messages are sent (online, computer dealing): parked by the user until it happens again
- [x] Part G: no-choice pop-ups close after 5 s, same moment on every phone (built, not committed)
- [x] Part H: Deal again once per round (built, not committed)
- [ ] Phone checklist 9ap.7 (phone test pending)

## Phase 4ab — Plan 9ar: fixes after the 3.0.5 test (`PROJECT.md` 12aa; build guide `CODE.md` 9ar; approved 03:49 2026-11-21; builds 3.0.6, 3.1.0, 3.2.0)
- [x] Build 1 (3.0.6, Parts A to J): built and committed; checks in DEVLOG 2026-11-21 04:10. Pushed (3d27c10).
- [ ] Build 1 open: online phase for Part A (3 phones, one round-end pop-up); `voice_shots.py` check for Part B; joining-phone check for Part H
- [x] Build 2 (3.1.0, Parts K to P): built, committed and pushed (c7a98c5; gates in CODE.md 9ar.5 and DEVLOG 2026-11-21). K: last-two pick-up once per round; L: winner picks the dealer (`chooseDealer`); M: Ultimate Round confirm; N: "Look at my cards"; O: Stats for players out; P: version 3.1.0. Waiting for the phone test.
- [x] Build 3 (3.2.0, Parts Q to S): built, committed and pushed (6313be3; gates in CODE.md 9ar.5 and DEVLOG 2026-11-21). Q: rows never exceed the window, table scaled to its measured slot (`ui/fit.ts`); R: 15-size matrix in `tablet_check.py` (`--safe`, `--vote`); S: version 3.2.0. Open: iPad check (Safari and home-screen app), item 13 of 9ar.4.
- [ ] Build 3.2.1 from `CODE.md` 9ar.6: built and tested, not pushed. Done: table scale report, "Out so far", six browser checks updated, arena 500, matrix runs, gates. netvotes fixed (Opus 12:50). Build 1 checks A (`--only g`) and H pass (Opus 14:45). Open: test build to be shared.
- [ ] Phone checklist 9ar.4 on the test builds (items 1 to 12 on 3.1.0, item 13 on 3.2.0)

## Phase 4z — One round-end pop-up, tap or 3.5 s pop-ups, notices, voice chat online (plan 2026-11-19 16:38, `PROJECT.md` 12z, build guide `CODE.md` 9aq, mockups https://claude.ai/artifact/EtHkCqc94hdHkajLMwB44S; approved; for Haiku)
Build 1, 2.39.0:
- [x] Part A: one pop-up at the end of a round (`roundEnd`) (built 2.39.0, not committed)
- [x] Part B: one phone tap anywhere (no timer); network 3.5 s, tap closes yours, done row (built 2.39.0, not committed)
- [x] Part C: small notices on the felt (don't hold play) (built 2.39.0, not committed)
- [x] Part D: "What happened" in the round note (built 2.39.0, not committed)
- [~] Part E: 2.39.0 built; checks run (see CODE.md 9aq.6); no-flash and overlap screenshots NOT yet done; test build published; phone checklist 9aq.7 items 1 to 8; push on "push"
Build 2, 3.0.0 (after build 1 is pushed):
- [x] User: TURN key in Cloudflare; the secrets are set directly on the Worker (the user's instruction: `server.yml` NOT changed, so the GitHub secrets step in 9aq Part L does not apply)
- [x] Part F: `/rooms/<id>/turn`, monthly cap 3000, STUN fallback, server tests (built 3.0.0, not committed; see CODE.md 9aq.6)
- [x] Part G: `src/net/voice.ts` (mesh, signals through the host, mic off by default, page hidden turns it off, talk detection, music dip) (built 3.0.0)
- [x] Part H: lobby mic and Voice buttons, per-player mute buttons, mic state; `LOBBY_PROTOCOL` 13 (built 3.0.0)
- [~] Part I: top bar buttons, seat talk ring and badges, seat card built. NOT built: landscape rail (item 2). Seat card not checked on screen (skipped in `voice_check.py` at the deal stage)
- [x] Part J: Voice sheet, storage `pubby.voice` (mutes remembered by name) (built 3.0.0)
- [~] Part K: 3.0.0; `voice_check.py` 31 of 31 (two runs); `online_check.py` 48 of 48; NOT done: screenshots at six sizes, flash check of the Voice sheet entrance, test build for build 2 (voice can't be tried on it). Push on "push"; phone checklist 9aq.7 items 9 to 18 on the live app
- [ ] Open bug, intermittent: Cat's lobby talk ring missed in 1 of 4 `voice_check.py` runs (not confirmed; see CODE.md 9aq.6)
Build 2 follow-ups, 3.0.1 (plan `CODE.md` 9aq.15, Opus 2026-11-19 18:25; questions answered 18:35: Option 1, drop results-panel mic, no relay line, add build 1 screenshots; APPROVED 18:38):
- [x] Part D: server and Pages deploys for 61716f1 green (user 18:37); `/turn` probe and two-phone join optional, the join is covered by the phone test
- [x] Part B: Cat's ring: 20 traced runs, 4 misses, all "Cat hears Ben" with Cat's link stuck in `new`; not on the H1 to H5 list (new candidate H6, offer dropped before the seat order is set). Not fixed; Opus to plan the fix (CODE.md 9aq.6 build 3)
- [x] Part A: landscape rail with voice (`railFit`, Option 1, 3.0.1); before: dealing overlap at 740×360 (jokers chip on 😂); after: no overlaps, menu shelf (built, not committed)
- [~] Part C: `voice_shots.py` written; last run stopped early (deal step and mic toggles); not yet passing; 8-person lobby, all-marks seat and build 1 scenes NOT done; by-eye check NOT done
- [x] Part E: 3.0.1 committed and pushed on the user's word (19:39), phone test skipped by the user; check, unit tests 624 of 624, online 48 of 48, landscape 24 of 24, voice_check x5 154 of 155; test build published (private link, no voice); NOT pushed (waiting for "push"); phone checklist 9aq.7 items 9 to 20
Fixes after the 3.0.1 check (plan `CODE.md` 9aq.16, Opus 2026-11-19 19:40; APPROVED 19:39):
- [x] Fix 1: keep voice offers that arrive before the seat order (H6, confirmed); 10 s stuck-link retry; unit tests (built, 3.0.2)
- [~] Fix 1 gate: `voice_check --repeat 20 --trace` NOT 20 of 20 (runs 1 to 3 31 of 31; run 4 failed at Ben's join step, batch stopped). Opus 20:45: cause found, an app bug (the passcode box is rebuilt by every room-list push and loses the typing); fix planned in `CODE.md` 9aq.17
- [x] 9aq.17 (3.0.3): Fix A (passcode heading updated in place), Fix B (`online_check.py` phase F, 5 of 5; full 53 of 53), Fix C (`voice_check.py` ends a failed run cleanly); `voice_check --repeat 20 --trace` 20 of 20 runs (640 of 640 checks)
- [x] Bottom action button: "Waiting for N" and stacked round buttons on landscape and tablets (3.0.4, CODE.md 9aq.18 build 6); was also in 3.0.1
- [~] 9aq.16 C2 all-marks seat (3.0.4, DOM test, passes) and C7 build 1 scenes (round-end and round note at 4 and 8 players; notice and done row at 8 players only, 4-player games didn't show them in every run)
- [x] Lobby polish (3.0.4, CODE.md 9aq.18 build 6): toast at the top; name shrinks before the Host chip; "Start · N players" under 380 px
- [~] 9aq.19 (3.0.5, approved 23:58, Q1 = each phone its own round-end sound, Q2 = chips on line 2; built 2026-11-20, CODE.md 9aq.19 build 7): A iPad table: safe-area insets in the layout (`viewsize.ts`), tablet_check `--safe 24,20` 61 of 63 (two bot-timing flakes), the unchanged 3.0.4 fails the same check; B round-end sound per phone, 6 tests; C lobby chips on line 2, checked at six sizes; D voice badge vs name pill: no overlap (110 of 110 at tablet sizes), not moved. Test build https://claude.ai/artifact/Uv6CtjBqygNtrXYWzzwt2t (private). Committed and pushed (main beba563). Still open: phone checklist 24 (iPad app), 25 (round-end sound, single player on the test build), 26 (host lobby on Android, live app after push); D on a real iPad with a long name
- [x] Fix 2: portrait bar overflow: `barFit`, same menu shelf (built, 3.0.2; 9 tests)
- [x] Fix 3: voice badge sized by `--u` (built, 3.0.2)
- [~] Fix 4: `voice_shots.py` taps Auto and the first-card seat; 150 of 150 at six sizes; NOT done: 8-person lobby, Voice sheet with seven others, all-marks seat, build 1 scenes (C7); by-eye check partial
- [~] 3.0.2: check clean, 638 of 638 tests, build ok, online 48 of 48, landscape 24 of 24, rail after 40 of 40; test build published (private link: https://claude.ai/artifact/3Y4a4YKJayvBL6RgkMrpiX); committed and pushed (main dcd6b4e); phone test not done yet (the user has not tried the mic on any version)

## Phase 4aa — Fixes and changes after the 3.0.5 test (plan 2026-11-21, `PROJECT.md` 12aa, build guide `CODE.md` 9ar; APPROVED 03:49, Haiku builds all three in one chat)

- [ ] Build 1 (3.0.6): A skip pop-ups on joining phones; B typing bar over ✕ in landscape; C 😂 gone after typing; D take-cards list vanishing (diagnose first); E joker order on the felt; F watch button; G take "no" note; H re-deal randomness test; I phrases (two lists)
- [ ] Build 2 (3.1.0): K one pick-up per round in the last two; L winner picks the dealer at the table; M Ultimate Round confirm; N look at your cards before the Deal again vote; O Stats while out
- [ ] Build 3 (3.2.0): Q measured layout (grid, no overflowing minimums); R screen-size matrix in tablet_check; iPad test

## Phase 5 — Polish

- [ ] Animations for slap and trick resolution
- [~] **Sound and music** (`PROJECT.md` 12b, `CODE.md` 9g; samples: https://claude.ai/artifact/Q54YRtsC8xME6LN7uAHzvZ)
  - [x] Feel decided: cosy pub card night, comic effects, not sentimental
  - [x] Music: Fireside Piano set (menu, during play, Ultimate Round, results) (2026-11-08)
  - [x] Paused = Click; take-cards request = Knock knock
  - [x] SLAP! = Huge; fireplace crackle kept; Resumed = click up; every other effect as on the sample page (2026-11-08 07:29)
  - [x] Sound on by default, music and effects both quieter; music and effects on/off and volume changeable mid-game from the sound button (2026-11-08 07:29)
  - [x] Plan for `src/audio/` approved (07:31), version 2.0
  - [x] Built: `src/audio/` (engine, music, sfx, settings), `src/ui/sound.ts` (sound button and sheet), hooks in the game; `testbed/sound_check.py` 37 of 37; playthrough 53 of 53, back 14 of 14, offline 20 of 20, unit tests 132
  - [x] User tested v2.0 on the phone (test link https://claude.ai/artifact/MSgwk5EHWy6Ri3hREFPYjf); iPhone silent switch still worth a check on GitHub Pages
  - [x] Commit and push v2.0 (10:07)
  - [x] **User feedback on the v2.0 test (08:22), approved 08:24, built into v2.0:**
    - [x] "Ding" after a card removed (the your-turn chime is no longer played)
    - [x] Effects no longer pile up: one big effect at a time (queued), small ones skipped while a big one plays, no tap sound on in-game buttons, music dips under big effects
    - [x] End-of-trick animation: trick stays on the felt 0.7 s, then (after the SLAP! pop-up) the cards slide to the waste pile or into the slapped player's seat; taps, pop-ups and sounds wait for it
    - [x] Shuffle animation (two riffles, 1.7 s) before the deal at game start, every new round and after a reshuffle vote
    - [x] Music off by default, effects on (user 08:56; settings key now `pubby.sound.v2`)
    - [x] HAHAHA! pop-up and laugh sound in the final two (higher last card); choice panel text cut to "Pick up or forfeit"
    - [x] "Lead any card" / Play button centred (same space on both sides of it)
    - [x] Less text, more visual: all 25 picks approved (09:27) and built (PROJECT.md 12a, CODE.md 9h): G1 to G5, D1 to D4, S1, T1, V1, W1, P1, H1 to H6, U1, R1 to R4
    - [x] G4 fixed: unplayable cards are greyed out from the moment the hand appears
    - [x] Quick rules: new Dealing card, how to play a card, what the table shows, secret votes, the target row, next round; the ? opens at the card for the screen; rules tables and one paragraph per line now render properly
    - [x] User asked to commit and push v2.0 (10:07)
- [ ] Accessibility pass (contrast, tap targets, screen reader labels)
- [ ] User adds more catch-phrases to `src/content/`

## Phase 6 — Optional accounts and sync (later, not v1)

- [ ] Decide between local profiles only and hosted sign-in (`CODE.md`, section 6b)
- [ ] If chosen: sign-in, cloud sync of profile history, privacy policy

## Phase 7 — Android app on Google Play (future, not v1; plan 2026-11-14, `PROJECT.md` 12q, build guide `CODE.md` 9ae; NOT STARTED)

- [x] Future plan written (docs only)
- [ ] Before any Play Store work: network slice 4, online rooms (Phase 4c), slice E, accessibility pass, every pending phone test, card glitch explained or gone
- [ ] User decides: Capacitor or Trusted Web Activity; store name and title; app id; tip button or nothing
- [ ] Check the name "Pubby" is free on Google Play
- [ ] Wrapper and app changes (`CODE.md` 9ae.1 to 9ae.2): server origin, join links, back button, exit, keep awake, camera permission
- [ ] GitHub Actions build of the signed `.aab` (9ae.3); user creates the upload key
- [ ] Privacy policy page; store listing art and text; Data safety; content rating
- [ ] Google Play developer account (user)
- [ ] Internal test, then closed test with 15 to 20 testers for 14 days in a row (9ae.5 checklist)
- [ ] Apply for production and release
- [ ] Marketing: short videos, store keywords (Bhabhi, Thulla, Get Away), societies and Reddit, launch before a get-together season
- [ ] Later, if wanted: iPhone App Store version

## Blocked

- (none)

## Phase 4f — Classic cards, see-through reactions, staying connected, computer players in Multiplayer (plan 2026-11-13, `PROJECT.md` 12g, build guide `CODE.md` 9u; not built)

- [x] Plan and mockup written (docs only)
- [ ] User approves the plan and the mockup
- [x] **2.24.0 (built, not pushed):** Part B see-through reactions sheet; Part D classic card faces and fanned hand; Part E table (edge fans, thrown pile, waste pile in the corner); checks; user's phone test; push
- [x] **2.25.0 (built, not pushed):** Part A away seats (10 minutes), host and joiner reconnect online, room kept on the list, server change and deploy; checks; phone test on two networks; push
- [x] **2.26.0 (built, not pushed):** Part C computer players in Multiplayer (replaces Phase 4b slice F); checks; phone test; push

## Phase 4i — The game fits on one screen, full version number (plan 2026-11-13 20:48, `PROJECT.md` 12j, build guide `CODE.md` 9x; built, not committed)

- [x] Answer the three open questions in `PROJECT.md` 12j (defaults used; user has not objected)
- [x] **2.29.0:** full version and "updated" notice (9x.1); `gameLayout` with tests; `fanLayout maxH`; fixed game grid for every stage (9x.2); landscape (9x.3); checks passed; phone test passed (user, 2026-11-15); on main

## Phase 4j — Missing-suit notices that stay until everyone taps OK (plan 2026-11-13 20:54, `PROJECT.md` 12k, build guide `CODE.md` 9y; built, not committed)

- [x] **2.30.0:** `leadNotice` phase and `seenNotice` action with tests (9y.2, 9 tests pass); notice screens (9y.3, not yet seen in a browser); checks passed (377 tests); phone test passed (user, 2026-11-15); on main

## Phase 4k — Computer players that learn from you (plan 2026-11-13 21:25, `PROJECT.md` 12l, build guide `CODE.md` 9z; plan approved 2026-11-15; target 2.35.0; NOT BUILT)

- [x] **Decision (2026-11-15):** option 1, within a game (`PROJECT.md` 12l)
- [x] Opus plan review (2026-11-15): off by default; Normal and Hard only; fairness and hidden-card test confirmed; habits = bold follow, high lead (6 chances each), early joker (3 chances) (`CODE.md` 9z.1 to 9z.3)
- [x] User approved the finished plan (2026-11-15, "Push")
- [x] Step 1: `src/ai/learn.ts` and `tests/ai/learn.test.ts`, including the hidden-card test (`CODE.md` 9z.6; 23 tests, no app change, not in the app yet)
- [x] Step 2: arena `--learn`, `--people`, `--people-style`; neutral rates measured (2000 games) into `LEARN_TUNING` (2026-11-15, not committed; no app change)
- [ ] Step 3: wire into `moves.ts` / `decide.ts`; regression test (learning off = 2.34.2 moves); arena bars (9z.5). BUILT 2026-11-15, pushed to `main` (and branch `phase-4k-step-3`) on the user's "push to main" (no version bump, per the user): regression and fair-play (learning on) pass; bars 1, 2, 4 pass; bar 3 open, its wording needs your decision (`CODE.md` 9z.5)
- [ ] Step 4: driver, storage, setup switch, Multiplayer host switch, `?learnlog=1` readout; version 2.35.0 — **DROPPED 2026-11-22: replaced by plan 9at**
- [ ] Step 5: MD files, test build, phone checklist (`CODE.md` 9z.5), push after the user says "Push it" — **DROPPED 2026-11-22: replaced by plan 9at**

## Phase 4l — Scroll place, Fast forward in the hand area, buttons that fit, neater last-trick stack (plan 2026-11-13 21:33, `PROJECT.md` 12m, build guide `CODE.md` 9aa; BUILT 2.31.0, not committed)

- [x] User approves the plan ("Build CODE.md 9aa (version 2.31)", 2026-11-13)
- [x] **2.31.0:** Part A scroll place kept on every redraw; Part B Fast forward / Skip where your cards were; Part C deal bar and round-start buttons fit, jokers chip in the top bar, target row at the top of the table; Part D last-trick stack step and corner index; tests; checks
- [x] User's phone test (`CODE.md` 9aa.2): passed (user, 2026-11-15)
- [x] Test bot gap (found 2026-11-13, fixed 2026-11-15): `testbed/bot.js` now taps the missing-suit notice's OK. Playthroughs at 2, 3, 5 and 8 players pass (11 and 32 checks).

## Phase 4m — The asker's vote is YES; a vote waits until everyone has voted (plan 2026-11-13 22:04, `PROJECT.md` 12n, build guide `CODE.md` 9ab; BUILT 2.32.0, not committed)

- [x] User answered the two questions (asker is YES on every vote; everyone votes before a decision)
- [x] User confirmed the open detail in `PROJECT.md` 12n ("Count early is fine": missing votes count as not-yes)
- [x] **2.32.0:** Part A rules (`tallyVote` waiting, asker's ballot); Part B screens and quick rules; Part C tests (386 pass); `npm run check` and `npm run build` pass
- [x] Testbed (`testbed/main.ts`) asker's vote: confirmed fixed by the user (2026-11-15)
- [x] User's phone test (`CODE.md` 9ab.5): passed (user, 2026-11-15)

## Phase 4n — Seat discs with initials, option D (plan 2026-11-13 22:46, `PROJECT.md` 12o, build guide `CODE.md` 9ac; BUILT 2.33.0, not committed)

- [x] User chose option D from the mock-ups; same initial → second letter (user)
- [x] **2.33.0:** Part A `seatInitials` + tests; Part B layout; Part C drawing and CSS; Part D checks and headless screenshots
- [x] User's phone test (`CODE.md` 9ac.5): passed (user, 2026-11-15)

Also open from this session (not committed): 2.32.1 and 2.32.2 fixes (Fast forward and Skip, one Stop, no sound while they run, "You" pill not cut off); see `DEVLOG.md`. Phone test of 2.32.2 still to do.

## Phase 4o — Points table, typed messages, away notice, seats over fans, cards on "who leads?" (plan 2026-11-14 00:09, `PROJECT.md` 12p, build guide `CODE.md` 9ad; BUILT 2.34.0, pushed; phone test pending)

- [x] Part A: seat discs and names drawn over the fans
- [x] Part B: away notice floats over the table
- [x] Part C: your cards on "who leads?" (one phone: "Show my cards")
- [x] Part D: points table on results and game over
- [x] Part E: typed messages (protocol 9)
- [x] Part F: keep storage, back up and restore stats, old profiles load
- [x] Version 2.34.0 and checks done; the dealing-screen fix is in
- [x] Version 2.34.2: podium, "Last" row and "Round · total" caption removed on every results, game-over and network screen
- [x] User's phone test (`CODE.md` 9ad.7): passed (user, 2026-11-15)
- [x] Version 2.34.1: recent-message chips removed; nothing is saved from the reactions box (`CODE.md` 9ad.5 note)
- [ ] Watch: a played card or a suit symbol on the table once drew as a solid red or white box (phone screenshot, 2026-11-14; not reproduced in 46 plays; the last-trick spades showed the same). Fix only if it comes back.

## Plan 9as (3.2.2), approved 2026-11-22 09:19

- [x] A: Watch, Stats, their sheets and Fast forward / Skip stay during the trick animation (built 3.2.2, local commit, not pushed)
- [x] B: icon-only Watch and Stats buttons (built 3.2.2, local commit, not pushed)
- [x] C: computer players ask for cards only when fair imagined hands say it helps (Normal and Hard; built 3.2.2, local commit, not pushed)
- [x] Found and fixed: the random-level seat in the arena driver refused every dealer choice (`chooseDealer`), so bars failed (0 refused now; see DEVLOG 3.2.2)
- [ ] Phone test 3.2.2 (`CODE.md` 9as.5 and 9at.6 items 1 to 5)

- [x] 3.3.2 (built locally, Haiku 2026-11-25): pop-ups keep their `seen` state across redraws (`src/ui/layers.ts`, `popupStack`), joker held stays counted, no Deal again or hidden swap in the Ultimate Round (`CODE.md` 9ay.A to 9ay.C). Not yet pushed. Still to build: 9ay.D to 9ay.I (3.6.0), 9at.3 (3.4.0), 9at.4 (3.5.0), 9az (3.7.0).

## Plan 9at (3.3.0 to 3.5.0), computers read the table, adapt, hold grudges, think like people

- [x] User answers 9at.5 (09:11): replace the 4k counters, always on for Normal and Hard, readout hidden test tool only
- [x] User approves 9as + 9at (09:19: full plans, Haiku builds all four in one new chat)
- [x] Build guide written (`CODE.md` 9at.2 to 9at.6)
- [x] 3.2.3: record games with people for AI tuning (`CODE.md` 9au), built before 3.3.0 (local commit; not pushed). Left for later: pass-and-play lobby chip, two-person browser recording and share check, replay check (needs the actions), 100 KB size target (measured 334 KB)
- [x] 9at.1 prerequisites: 3.2.2 AI frozen in `testbed/ai_old/`; Easy golden `moves-3.2.2-easy.json` (DEVLOG 14:15)
- [x] 3.2.4: smaller recordings with a replay check, pass-and-play chip, recording browser checks (`CODE.md` 9av.B, 9av.C). Size target 100 KB missed (186 KB measured; Opus decides a format change); the replay is in; DEVLOG 3.2.4
- [x] 3.3.0 built locally on `wip-3.3` (not pushed): play history, hints, weighted deals, Hard uses them, hidden readout behind `?learnlog=1` (9at.2, 9av.A, 9aw.3 steps 1 to 6). **Arena bar vs old Hard FAILED** (see DEVLOG); waiting for the user's test and "push"
- [x] Recording size decided: 100 KB target dropped, ~190 KB accepted, ceiling 209,700 bytes (`CODE.md` 9aw.1)
- [x] 3.3.1: fix sharing AI recordings on Android (`.txt`, share only counts when it opens), Save to phone, Delete keeps a 14-day Restore (`CODE.md` 9ax). Built and pushed to `main` on the user's "push"; phone test on GitHub Pages still to do (9ax.6). User lost 20 games to this bug on 3.3.0
- [x] 3.4.0 built locally (Haiku 2026-11-25, not pushed): Normal reads the table (weighted deals), per-person trust (`trust.ts`), situation scale (`situation.ts`), 4k habits removed. **Arena bars failed:** Normal vs old Normal 2.514 vs 2.487 (needs 0.03 better); Hard vs old Hard 2.496 vs 2.504 (needs 0.03 better). Existing bars and the bluffer bars pass. See DEVLOG 3.4.0. Read sharpness kept at 0.75 (the plan's value) for the 30% unit test.
- [x] 3.4.1 (Opus decisions 2026-11-25 17:30, `CODE.md` 9at.3 decisions and built notes): "will be beaten" rule fixed and made **Hard only** (user 18:46), trust starts at 1.0, sharpness stays 0.75. Arena pooled over three seeds: Normal +0.021, Hard +0.023 over old (accepted). Pushed to main.
- [ ] Phone test of 3.4.1 (nothing new to see on screen: computers play a little differently; the ☰ "What they think" readout with `?learnlog=1` shows "Reads X: 100%" until someone breaks a hint).
- [x] 3.5.0 built locally (Haiku 2026-11-25, not pushed): grudges (`grudge.ts`), rival tie-break on leads, rival lines with `{name}` on every phone, human timing for Normal and Hard (`CODE.md` 9at.4). Refusals per 9ay.F (below). Arena: grudges on vs off within the 0.02 gate (Normal −0.007, Hard +0.007); speed in budget; `--bars` result in DEVLOG.
  - [x] Dropped by the user (2026-11-25): rival choice when slapping (PROJECT 4.1 makes the slapped player fixed by the trick)
  - [ ] Not built: rival tie-break for follow cards (leads only)
  - [ ] Not unit-tested: the rival lead tie-break directly (fair play and arena cover it)
  - [ ] Hard refusal in the Ultimate Round: a stand-in (no refusal with three or fewer players left), not the Ultimate Winner check
  - [ ] Phone test of 3.5.0 (rival lines and the timing; a test build is needed before a push, per CLAUDE.md rule 5)

## Plan 9ay (3.3.2 and 3.6.0): pop-ups that never flash, hidden jokers, Ultimate Round, endgame computers (`CODE.md` 9ay, `PROJECT.md` 12ab; approved 2026-11-25 11:17)
- [x] User approves 9ay (2026-11-25 11:17; swap off in the Ultimate Round)
- [ ] 3.3.2, built before 3.4.0: Part A one pop-up layer (`layers.ts`, `popupStack`, node reuse, `layers.test.ts`, `flash_check.py`, CLAUDE.md line); Part B jokers held with the last normal card stay in the count; Part C no Deal again and no hidden swap in the Ultimate Round
- [x] Part F (refusing take-cards asks) built as 3.5.0 with 9at.4 (Easy keeps the old rule)
- [ ] 3.6.0, after 3.5.0: Part D final-two pick-up by rollouts; Part E forfeit a lost last two; Part G flush out; Part H less predictable asks; arena bars 9ay.I
- [ ] Phone checklist 9ay.J

## Plan 9ba (3.6.1): computers don't keep people waiting (`CODE.md` 9ba; approved 2026-11-26 12:07; built before 9az)
- [x] User approves 9ba (2026-11-26 12:07)
- [x] A think during the wait (settle gap, 1.2 s leftover cap, reactions held until pop-ups close) — built 2026-11-26 (`src/ui/bots.ts`, `src/ai/persona.ts`)
- [x] B quiet events don't restart the thinking — built 2026-11-26
- [x] C a phone busy over 8 s no longer holds the game (hourglass stays) — built 2026-11-26 (`src/net/busy.ts`)
- [x] D `testbed/recording_gaps.py` built; numbers in DEVLOG (the 2026-11-26 file itself was not on disk, see DEVLOG)
- [x] E tests (`tests/ai/timing.test.ts`, `tests/net/busy.test.ts`); 769 of 769 pass
- [x] F version 3.6.1, MD files, test build (single-player build published; online items need the live app)
- [ ] Phone checklist 9ba.G (items 1 to 5 need an online room; item 6 and 7 in the test build); push on "push"
- [ ] User shares new recordings to check the targets in 9ba.D (computer after slap/out median under 4.0 s, p90 under 5.5 s)

## Plan 9az (3.7.0): Classic and Like people computer players, Settings switch (built 2026-11-26, on main as dbcb0c7; `CODE.md` 9az, `PROJECT.md` 12ac; approved 2026-11-25 11:17)
- [x] Settings switch, saved style per game, host's style in network games
- [x] Like people rules 9az.2 items 1 to 7 (`src/ai/people.ts`, `PEOPLE_TUNING`)
- [ ] `testbed/recording_stats.py` and arena `--people-from` (moved to 9bb.E; recordings now in `testbed/recordings/`)
- [x] Tests and bars 9az.4 (789 of 789; arena and golden bars met)
- [ ] Phone checklist 9az.6 (not yet run on a phone)
- [ ] One test build for all five, combined checklist 9at.6 + 9au.6, push on "push"
- [ ] User shares recordings (aim 30 to 50 games); Opus studies them and retunes 9at

## Plan 9bb (3.7.1): Like people closer to the recordings, clear style switch (`CODE.md` 9bb, `PROJECT.md` 12ad; built 2026-11-26, on main as 4339d8e)
- [x] A Settings switch: chosen style filled green with a check, other outlined, line under it follows the choice
- [x] B Like people asks later (trick gate + 4) and only with 6 or fewer cards
- [x] C Like people attack leads (built; rate 2.7 per 100 leads on Normal, below the ~10 target, see DEVLOG 3.7.1): lowest card into a known missing suit when a later player likely goes higher (about 12%)
- [x] D Middle leads 0.27 (built; rates below the recorded 27 to 30%, see DEVLOG 3.7.1) from trick 8 on (Chancer 0.35)
- [ ] E `testbed/recording_stats.py` (NOT built: hand rebuild needs a design choice, Opus) and arena `--people-from`, using `testbed/recordings/2026-11-26.json`
- [x] F Tests, golden (Classic = HEAD), arena bars (Normal −0.001, Hard −0.004, both pass; people seats = 2 bot-code people)
- [x] G Version 3.7.1, MD files, test build (https://claude.ai/artifact/UL277MVj4cmJZG6RRcg7jG); pushed (4339d8e)
- [ ] H Phone checklist 9bb.H (user to test on the test build)

## Plan 9bc (3.7.2): missing suits by elimination, forfeit only when proven lost (`CODE.md` 9bc, `PROJECT.md` 12ae; plan approved and pushed 2026-11-28 00:57)
- [x] User approves 9bc (2026-11-28 00:57)
- [x] A recording `testbed/recordings/2026-11-28.json` added (game 0, full hands)
- [x] A `handsAt` in `recording_replay.ts`, `tests/ai/recorded.ts` positions from a recording (built, not committed: Project patch)
- [x] B memory works out a missing suit by elimination (Normal, Hard); `attackLead` tries the next suit; fair-play test; recorded positions logs 168, 2650, 2942 (built, not committed)
- [x] C `provenLost` exact last-two search (`src/ai/lasttwo.ts`) replaces `lockedLastTwo` for mid-play forfeits; logs 256 and 1432 proven lost (9bc.H.1) (built, not committed)
- [x] D log 1396 fixed (9bc.H.2); recordings store computer level and style (built, not committed)
- [x] D.5 anonymous player tag per profile in recordings (same friend, same tag across games; no names) (built, not committed)
- [x] E `testbed/recorded_leads.ts` before/after numbers (Classic 0; Like people leftovers accepted, `CODE.md` 9bc.I)
- [x] Opus answers to the build stop (`CODE.md` 9bc.H, 2026-11-28 07:00): no rules question; fix Hard's 12r guard for log 1396; build player tags
- [x] C.6 first arena (2000 games, no `--rotate`): Normal 2.994 vs 3.009 (passes); Hard 3.032 vs 2.952 (fails). Bar changed to 0.03 with `--rotate` (`CODE.md` 9bc.I)
- [x] I.1 Project patch applies cleanly; `testbed/ai_base371` made; `npm run check` passes; full `npm test` 819 of 819 (2026-11-28)
- [x] I.2–5 arena runs (`--rotate`): Run A Hard +0.048 (600 games), final Hard 2000 games +0.038 (bar 0.03 failed). Opus diagnosis: no single 9bc change causes it (old 12r, old forfeit and no deduction all about +0.04; control with 3.7.1 on both sides −0.035). User accepted the gap (13:13); Normal check dropped (`CODE.md` 9bc.J)
- [ ] J.2 forfeit only when lost whatever either player plays (`src/ai/lasttwo.ts`, `every` on the other player's turn) plus test; logs 256 and 1432 still proven lost
- [ ] J.3–4 `npm run check`, full `npm test`; `recorded_leads.ts` and one 600-game Hard run for DEVLOG (no bar)
- [ ] F version 3.7.2, MD files, test build; push on "push"
- [x] J forfeit only when lost whatever either player plays (`CODE.md` 9bc.J, Haiku 2026-11-29; built, not committed); logs 256 and 1432 now no forfeit
- [ ] G phone checklist 9bc.G

## Plan 9bd (3.8.0): random seats per game or every round (`CODE.md` 9bd, `PROJECT.md` 12af; plan approved and pushed 2026-11-28 00:57)
- [x] User approves 9bd (2026-11-28 00:57)
- [x] A two exclusive switches on every setup screen (3+ players), arrows hidden when on (built 2026-11-29, Haiku; not committed)
- [x] B `seating` in the session, `seatsShuffled` event, a different circular order each draw, bots follow the new order (built, not committed)
- [x] C "New seats" pop-up in the existing `popup` layer queue (`popupsFor`), in the host's wait list; `flash_check.py` PASS (built, not committed)
- [x] D tests: `tests/session/seating.test.ts`, `seating-switch.test.ts`, 200 bot games, recording replay, `online_check.py --only j` (10 of 10)
- [~] E version 3.8.0 and MD files done; test build made; push waits for "push" and the phone test
- [~] F phone checklist 9bd.F (`CODE.md` 9bd.F): item 3 passed (user 2026-11-29, 5-person Online game, seats each round; recording `testbed/recordings/2026-11-29.json` confirms a new table every round and play in the new order). Items 1, 2 and 4 not reported yet
- [ ] Quick rules (`PROJECT.md` 13): one line on random seats, after the phone test

## Plan 9bh: faster checks (`CODE.md` 9bh; approved 2026-12-02 07:52; build before 9be; no new version)
- [x] User approves 9bh (2026-12-02 07:52)
- [x] A fast and slow test sets (`npm test`; `npm run test:slow` and `test:all` run everything); CI runs `test:all`
- [x] B trim (2026-12-02, Haiku): seating 200 → 30 games; fair-play five share one 200-position set (`tests/ai/sharedgames.ts`); forfeit, decide and seen share one set of bot games (cached on disk per code version, so the three files do not replay them). Slow set 2 min 25 s (target under 3)
- [x] C Pages workflow skips notes-only pushes (`paths-ignore`)
- [ ] D arena rule written in CODE 9bh.D (working rule, no code); nothing to run now
- [x] E browser checks (2026-12-02): lasttwo passes; lasttrick check fixed (a round-ending slap shows the round-over line in SLAP! before the tap; not an app bug), 3 of 3; react and ffstop retired from `run_checks.py` (user 11:29), run by hand only
- [x] F/G docs and DEVLOG times (fast set 64 s, full set 8 min 5 s on this machine); push on "push"

## Plan 9be (3.8.1): lock breaker (`CODE.md` 9be, `PROJECT.md` 12ag; approved 2026-12-02 00:30)
- [x] User approves 9be (2026-12-02 00:30)
- [x] A `lockedLead` and `certainlyVoid` in `src/ai/eval.ts` (next player certainly void in every suit I hold, no joker; built 2026-12-02, 3.8.1)
- [x] B `chooseTakeAsk`: ask the trapper first, skipping the usual gates (Normal and Hard, both styles; built, no second ask in the same window)
- [x] C `tests/ai/lock.test.ts` (13 tests, incl. recording log 1043: P3 asks P5); `takeask` test for the old 9as.3 hand updated to the lock rule; arena run for DEVLOG
- [~] D version 3.8.1 and MD files done; test build and the user's phone test pending; push on "push"

## Plan 9bf (3.9.0): attitude, grudges, payback, taunts (`CODE.md` 9bf, `PROJECT.md` 12ah; approved 2026-12-02 00:37)
- [x] User approves 9bf; rival deals even though the dealer gets one card fewer; mood never changes votes or play
- [x] A mood (cocky, sore, level) (`moodOf`, grudge.ts; built 3.9.0)
- [x] B new computer-only lines (appended), name filling for any target, 2 lines per trick cap (react.ts `attitudeFor`, bots.ts)
- [x] C payback: fade 0.85, close margin with grudge, rival deals, attack leads at the rival, refusals (moves.ts)
- [x] D tests (`tests/ai/attitude.test.ts`, 14 new; react and grudge tests updated)
- [~] E version 3.9.0 set; test build made; waiting for the phone checklist (CODE 9bf.E) before "push"

## Plan 9bg (3.10.0): small refinements to Like people (`CODE.md` 9bg, `PROJECT.md` 12ai; approved 2026-12-02 00:37)
- [x] User approves 9bg (no rate tuning; lowest-card leads and asks unchanged)
- [x] A Deal again by the cards only, no random rolls (built 3.10.0)
- [x] B follow timing (forced 600 to 1400 ms, choice at least 900 ms) (built 3.10.0)
- [x] C watching after going out (never into memory) (built 3.10.0; the optional "Watching you" line not built)
- [~] D version 3.10.0 set; test build made; no arena (9bh.D); waiting for the phone checklist (CODE 9bg.D) before "push"

- [~] **9bi** AI recordings panel matches the game (3.10.1, `CODE.md` 9bi): built and pushed 2026-12-04 (3.10.1); phone checklist 9bi.G open

- [x] **9bj** Agreed sounds (3.11.0, `CODE.md` 9bj): recorded card sounds, felt tap, shuffle once, recorded hard slap, Street Fighter slap Easter egg. Built and pushed 2026-12-04 (Haiku build, Opus push); single player tested OK by the user 20:31; multiplayer (9bj.G.2 item 9) and offline (item 10) still to test
- [x] **9bk** Street Fighter round end (3.12.0, `CODE.md` 9bk): Perfect for a Street Fighter name in 1st, You Lose when one gets away in the final two, every phone. Plan written 2026-12-04 (Opus); sample files in `src/audio/samples/`; built 3.12.0 (20:50); test build made, waiting for the user's phone test, then "push"
- [x] **9bk.H** Full Street Fighter roster for the egg (3.12.0, `CODE.md` 9bk.H): every distinctive name from SF1 to SF6, no ordinary first names, no guests. Built 2026-12-04 (Haiku); new test build made; waiting for the user's phone test, then "push"

- [x] 9bl.G resume (2026-12-08, Haiku): G.7 static styles.css check in (20 of 20 pass); full theme_check 125 checks pass with SLAP! and YES! reached; the vote sheet and HAHAHA! are not required (user approved the static check instead); npm run check and npm test (886 pass, 0 fail, 11 skipped) pass; run_checks 18 of 19 on the first run, online_check fixed for Windows and 81 of 81 on rerun. Local commit only, not pushed. See DEVLOG top entry
- [x] 9bl.H (RELEASED 4.0.0, merged into main 2026-12-09; planned 2026-12-08 22:15, Opus; built 2026-12-08 by a Haiku helper, `CODE.md` 9bl.H, branch `table-styles`, not pushed): H.1 Speakeasy SLAP! letters and border, H.2 Speakeasy round note background (commit 8d08a1b); H.3 "Show all pop-ups (test build)" (test builds only), H.4 Classic style as the default with the 3.12 look and side-by-side shots, H.5 checks and docs (commit d9622ac; docs commit after it). See DEVLOG 2026-12-08 (Haiku, build of plan 9bl.H)
  - [x] 9bl.H.6 dark-ink burst words in Modern pub and Clean modern (HAHAHA!, Badboy, PATHETIC!!!): no dark stroke or dark shadow, a light offset shadow instead (built 2026-12-08 by a Haiku helper, `CODE.md` 9bl.H.6, branch `table-styles`, not pushed). See DEVLOG 2026-12-08 (Haiku, build of plan 9bl.H.6)
  - [x] 9bl.H.7 reactions button is a minimal speech bubble line icon (X when open), styled like the top-bar buttons in all four styles (built 2026-12-08 by a Haiku helper, `CODE.md` 9bl.H.7, branch `table-styles`, not pushed). See DEVLOG 2026-12-08 (Haiku, build of plan 9bl.H.7)
  - [x] 9bl.H phone test (Opus, the user; passed 2026-12-09, user "all looks fine"; merged into main as 4.0.0): fresh open is Classic; Settings › Table style lists Classic, Modern pub, Clean modern, Speakeasy; "Show all pop-ups (test build)" shows every pop-up in each style; Speakeasy SLAP! letters clean; in Speakeasy tap R1, the round note has a solid background

## Plan 9bl (4.0.0): table styles, Modern pub (default), Clean modern, Speakeasy (`CODE.md` 9bl, `PROJECT.md` 12aj; approved and pushed 2026-12-08 14:12; first build on branch `table-styles` (5c3ca2b); fix round 9bl.G planned)

- [x] 9bl.A Fonts bundled in the page (Fraunces, Figtree, Bricolage Grotesque, Josefin Sans, Alfa Slab One, Limelight); built into `build.mjs` via `/*FONTS*/`
- [x] 9bl.B `theme.ts`, `data-theme` on `<html>`, theme variables in `styles.css` (`--t-*`; the gold role now follows the style)
- [~] 9bl.C The three styles' values: built from the table in `CODE.md` 9bl.C. Partly done: the canvas itself could not be read here, so the deco felt sunburst, pub card-back lattice and SLAP burst shades are approximations (see DEVLOG). Not yet: deco court-card tile details, joker star colour, secondary-button and lobby/stats/results colours, Speakeasy logo lines
- [x] 9bl.D Settings › Table style (above Computer players)
- [x] 9bl.E Checks: `tests/ui/theme.test.ts` 4/4 pass; `testbed/theme_check.py` runs (Playwright installed 2026-12-08; the contrast part is 9bl.G.7)
- [x] 9bl.F Version 4.0.0; test build published (https://claude.ai/artifact/LVRKMBQXFhbttyMdV5uE94); user tested 14:40
- [x] 9bl.G.5 `.gitattributes` (LF line endings) so the tests that fail on Windows pass (commit a346b4b; `npm test` 0 failures)
- [x] 9bl.G.6 browser checks run on Windows (`testbed/pwbrowser.py`: Playwright's Chromium when `/usr/bin/google-chrome` is missing; shots in `testbed/shots/`; npm via shell; UTF-8 logs; lobby_check `text_content`) (commit 19d84e6)
- [x] 9bl.G.7 readable-text check in `theme_check.py` over every screen the run reaches, in all three styles (commit a9ed35c; 0 text pieces under the reading rule; SLAP! and YES! reached in all three styles; the vote sheet and HAHAHA! are not required, the static check covers their colours instead, user 2026-12-08)
- [x] 9bl.G.1 to G.2 surface/ink variable pairs; the listed pieces fixed (BUILT on `table-styles`, not pushed)
- [x] 9bl.G.3 gear icon, sheet called Settings, sticky sheet head (the test names in sound/online/record checks follow)
- [x] 9bl.G.4 court cards option A (crown, letter, suit) in Modern pub and Clean modern
- [x] 9bl.G.8 Clean modern red text `#cf3a40` (open question 12aj-Q1, approved by the user 2026-12-08)

- [ ] Later (noted 2026-12-09): Speakeasy turn name (gold on the gold glow) hard to read on iPad; 6 Classic contrast items from 3.12 (HAHAHA! purple on green, YES/NO white text, red on gold turn label); `npm run test:all` fails on Windows (POSIX env syntax).

## Music: new soundtrack sets (mock-ups 2026-12-11, no plan yet)
Sound board saved in `design/music-board/` (open `index.html` through a local web server, e.g. `npx serve design/music-board`, since it loads its sounds from `s/`). Published copy: https://claude.ai/artifact/9x3DMnDfxtLCVcszUwKRav
- [x] Six mock-up sets, four tracks each (menu and lobby, during play, Ultimate Round, results), each set with its own tune used in all four tracks: Synthwave "Night Drive" (Pubby tune), Techno "Warehouse", Pop "Big Night Out", Rock "Garage Band", Synth "Arcade", Techno "Peak Time".
- [x] Instruments and drums are recorded samples (FluidR3 GM by Frank Wen, CC BY 3.0, via midi-js-soundfonts; drums from TidalCycles Dirt-Samples and Chris Wilson's web-audio-samples). User: still sounds less real than a Gemini (Lyria) track they made.
- [ ] **Upgrade pass on one set (Pop or Rock first), to compare:** better free instruments (multi-layer recorded grand piano, real strings, stereo drum kit), human feel (small timing shifts, varied note strength), a proper mix (left/right placement, EQ per instrument, bus compression, better reverb). Expected: clearly better than now, still not as real as a produced track.
- [ ] Alternative: user makes tracks in Gemini (no vocals; prompt template given 2026-12-11), Claude trims each into a clean loop and adds it to the sound board. About 1 MB per one-minute track.
- [x] Gemini tracks uploaded to branch `theme-music-assets` (16 files); loops checked and chosen on the loop board (2026-12-12), times in `design/music-styles/loops.json`, Rock menu/results start later to skip voices.
- [x] Mock-ups: music sets paired with table styles, two new styles (Neon 80s, Warehouse), colour check (2026-12-12, `design/music-styles/`).
- [x] User answered `PROJECT.md` 12al-Q1 to Q5 (2026-12-12): music follows style, changeable in Settings; Classic/Speakeasy keep Fireside Piano; add Neon 80s and Warehouse; fix danger-red; Rock starts fine.
- [x] User made Gemini Fireside Piano (2026-12-12); loops checked and picked (Fireside playing moved by the user); all 20 times in `design/music-styles/loops.json`.
- [x] Opus plan for Haiku: `CODE.md` 9br (target 4.3.0).
- [x] User approved 9br (2026-12-12, option 2, 80 kbps).
- [x] Haiku helper builds 9br on branch `theme-music` (BUILT 2026-12-12, not committed; 4.3.0). Done: 9br.A (20 files, 15.4 MB, `testbed/tools/encode_music.mjs`, `musicfiles.ts`), B (build copies `dist/music`, `sw.js` music cache), C (`musicset.ts`, `music.ts`, `musicdownload.ts`), D (Settings › Music row), E (Neon 80s and Warehouse, fonts, six-style grid), F (`--t-danger-ink`), G.1 (`music_check.py`, `theme_check.py`), G.2 (`music_play_check.py`), H (version, MD files, test build).
- [x] 9br.I built (Haiku, 2026-12-12, not committed): no old piano while a file loads; `music.ts` plays nothing until the file is ready, then a 1.5 s fade-in after silence; code-made songs removed; check added to `music_play_check.py`.
- [ ] After the 4.3.0 push: open the live app once online, then flight mode, check every set plays (9br.H item 7).
- [x] Card decks from Gemini: all six styles checked and saved in `design/music-styles/decks/` (not in git, 86 MB). Cut to 400 x 560 (9bs.A, Opus) and used in the app by plan 9bs (4.4.0).
- [ ] 9br.G.3 offline check still to do: build, open once online, wait for `pubby-music-v1` to hold 20 files, block the network, check every set plays; a second build must not fetch music again. Needs a browser with a real service worker (not file://).
- [x] 9br test build checklist: phone-tested by the user 2026-12-12 ("It's fine. Push it"). Item 7 (offline) can only be checked on the live app.
- [ ] User picks sets/tracks; then an Opus plan for Haiku (swap the music, or a Settings › Music choice per phone, with Fireside Piano kept as an option).
- [ ] Before any public release: credit FluidR3 (CC BY 3.0) in the app; check the drum sample licences (unclear) or replace them; check Google's terms for Gemini-made music if used.

## Plan 9bs (4.4.0): picture card decks (`CODE.md` 9bs, `PROJECT.md` 12aj; approved 2026-12-12; BUILT by Haiku 2026-12-12, not committed)
- [x] Opus plan for Haiku: `CODE.md` 9bs (target 4.4.0), approved by the user 2026-12-12 ("Yes go ahead").
- [x] 9bs.A (Opus): 324 card files (six styles x 54: 52 cards, joker, back; 400 x 560 WebP) in `src/pwa/cards/<style>/`.
- [x] 9bs.B: build copies `dist/cards`; `sw.js` cache `pubby-cards-v1` (cache first, kept by the clean-up); `src/ui/cardfiles.ts` (the 324 paths); `src/ui/carddownload.ts` (background download, style in use first, 5 s after start).
- [x] 9bs.C: `cardFace` shows the card's picture only; if the picture can't load, the short label shows as text (`.card-text`).
- [x] 9bs.D: drawn cards kept, unused: `src/ui/cards-drawn.ts`, `src/ui/cards-drawn.css` (not in the build).
- [x] 9bs.E: picture CSS in `src/ui/styles.css` (card, tiny-card corner, `--t-back-img` per style, card backs and Settings previews).
- [x] 9bs.F: `testbed/card_check.py` (324 files, six styles' hands and backs, text fallback), added to `testbed/run_checks.py`. No existing check needed a change.
- [x] 9bs.G: version 4.4.0; MD files updated; test build made (`PUBBY_TEST=1`).
- [ ] 9bs test build: user tests on the phone (checklist in `CODE.md` 9bs.G.2). Nothing committed until the user says so.
- [ ] 9bs commit: `src/pwa/cards/` is new and untracked; add it with the rest of 9bs when the user approves the push.
- [ ] 9bs offline check on the live app (flight mode, every style's cards), like 9br.G.3. Not checked by `card_check.py`.

## Plan 9bm (4.1.0): play styles (`CODE.md` 9bm, `PROJECT.md` 12ak; build guide written 2026-12-11, approved 2026-12-12; BUILT by Haiku 2026-12-12, not pushed)
- [x] User answers 12ak-Q1 to Q5 (2026-12-11).
- [x] Seat-to-person list: user pasted it (29 Nov, 1 Dec); 27 Nov and 23 Nov 22:26 matched by habits. 25 Nov 23:35: user to check.
- [x] Opus writes the build guide: `CODE.md` 9bm (2026-12-11).
- [x] User approves 9bm (2026-12-12); Deal again K and C corrected by Opus before the build.
- [x] IDs in recordings: already built as player tags (3.7.2, 9bc.D.5).
- [x] Opus worked out the styles (Host, A, B, C) and proposed names (PROJECT 12ak). D waits for more games.
- [x] User approves the style names (2026-12-11).
- [x] Build 9bm (4.1.0) by a Haiku helper, 2026-12-12 (not pushed): 9bm.A playstyles.ts; 9bm.B stylelayer.ts and hooks in moves, decide, persona, memory, bots; 9bm.C Settings Styles button, storage, recording; 9bm.D single-player chips and lobby chips; 9bm.E tests, style_check.py, arena --plays; 9bm.F version 4.1.0. See DEVLOG 2026-12-12 (Haiku, build of plan 9bm).
- [x] 9bm watch roll fixed (9bm.G item 1, murmur3 finaliser after FNV-1a, 2026-12-12): playstyles.test.ts passes; npm test 891 pass, 0 fail.
- [x] Opus review of the build, the test build (`dist/index.html`, PUBBY_TEST=1), phone test, then ask to commit and push (done with 4.2.0, 2026-12-12).

## Plan 9bn (into unpushed 4.1.0): known-slap guard, no computer watch requests (`CODE.md` 9bn, `PROJECT.md` 12al; approved 2026-12-12)
- [x] Haiku builds 9bn (memory fields, slapGuard, no chooseWatch in decide, tests, arena report, test build), 2026-12-12, not committed. See DEVLOG 2026-12-12 (Haiku, build of plan 9bn).
- [x] Opus re-ran the slap check: 0 bad leads in 1,463 (2026-12-12). Arena 600 games x3: 0 refused, 0 crashed.
- [x] Committed to branch `play-styles` on the user's word (2026-12-12), not pushed to main.
- [x] User phone test of 4.1.0 (play styles + 9bn): tested together with 4.2.0, merged to main 2026-12-12.

## 9bo (2026-12-12): 11 Dec recording findings and "Recording is off" reminder (`CODE.md` 9bo, `PROJECT.md` 12am; branch `play-styles`)
- [x] 11 Dec recording added as `testbed/recordings/2026-12-11.json`; findings per style written up (9bo.A).
- [x] User decides which 9bo.A findings go into the styles: tested in 9bp.K, none helped; only the Deal again line and the Hard brain went in (2026-12-12).
- [x] Haiku builds 9bo.B (lobby line "Recording is off" with Turn on), as 4.2.0 on `play-styles` (built, not pushed).
- [x] Haiku builds 9bo.C (rename "The Folder" to "The Wildcard", shown name only), as 4.2.0 (built, not pushed).

## 9bp (2026-12-12): 4.2.0 computers, recording, colours, sounds (`CODE.md` 9bp, `PROJECT.md` 12an; branch `play-styles`)
- [x] User approves the 9bp plan (2026-12-12).
- [x] Haiku builds 9bp.A to E with 9bo.B and 9bo.C as 4.2.0 (built, not pushed; 9bp.B item 8 not needed, setup is not saved).
- [x] User tests 4.2.0 on a phone (test build), then Opus reviews the Stats tab contrast and the card sound re-measure before the test build.
- [x] 9bp.F item 1 (Deal again vote line, worst 25% of hands) built by Haiku as 4.2.0.
- [x] 9bp.F item 2 (blended style numbers): dropped after the 9bp.K tests (no gain).
- [x] 9bp.H score table colours inside the Stats sheet built as 4.2.0 (places and awards clash noted in DEVLOG).
- [x] 9bp.J Places rows inside the Stats sheet: CSS built as 4.2.0, 12 screenshots re-taken (Opus to check the contrast).
- [x] 9bp.K items 1 to 4 built as 4.2.0: `forfeitExtra` (Wildcard 0.15, play unchanged), `tweakPlayStyle` testbed hook, arena `--tweak`, tests.
- [x] 9bp.K item 5: the 600-game style test runs (Opus, 2026-12-12; results in `CODE.md`).
- [x] 9bp.M items 1 to 3 (slap mode test switch: `setSlapModeForTest`, arena `--slap-mode`, tests) built by Haiku as 4.2.0; item 4 (the 300-round slap runs) is WAITING for Opus.
- [x] 9bp.N top-two slap rule for every Hard computer (Classic Hard included; `search` and `rule` test-only) built by Haiku as 4.2.0; tests updated and a Classic Hard test added; checks pass (see DEVLOG 2026-12-12 Haiku, build of 9bp.N).
- [x] 9bp.I test tools built: solo_check chip checks, arena `--plays` with `--levels` and `--style`, Stats sheet screenshots in four themes.
- [x] Opus reviews the tab screenshots and re-measures the cleaned card sounds; test build published 2026-12-12.
- [x] 9bp.L item 1 (testbed support: `habit` per style, `tweakPlayStyle` takes `base` and `habit`, arena `--tweak` string values) built by Haiku as 4.2.0; tests and smoke run pass. Item 2 (the Opus runs) is WAITING.
- [x] 9bp.L item 5 (Hard brain for Speedster and Wildcard; `base: 'hard'` in `src/ai/playstyles.ts`, habit stays 0.35, Tortoise stays Normal) built by Haiku as 4.2.0; checks pass (see DEVLOG).
- [x] User tested 4.2.0 on the phone ("It's fine now"); committed and merged to main as 4.2.0 (2026-12-12). This also brings 4.1.0 (play styles, 9bm/9bn) to main.

## 9bq (2026-12-12): card sounds' 240 Hz hum (`CODE.md` 9bq)
- [x] APPROVED 2026-12-12, built by Haiku as 4.2.1: 240 Hz notch in `cleanSample` (`src/audio/clean.ts`), test (`tests/audio/clean.test.ts`), version 4.2.1; test build published, tested by the user and pushed to main 2026-12-12.
- [x] 9bs picture card decks phone-tested by the user 2026-12-12 ("It's fine. Push it now"), pushed as 4.4.0.
- [ ] After the 4.4.0 push: one online start, then flight mode, check every style's cards and music.
- [ ] Classic contrast in theme_check (Yes, No, haha burst: 3 fails, the same on 4.3.0): separate fix if wanted.
- [ ] sound_check "menu music on the setup screen" is late with 4.4.0 (card and music downloads start together); netvotes_check page-error check saw failed loads. Look into both.
- [x] Planned 2026-12-15 as `CODE.md` 9bw. Was: LATER (user idea 2026-12-12): a splash screen at start that fades in and out before the menu; while it shows, the menu music, the current style's cards (and anything else needed) load, so the menu music can start straight away instead of after silence. User answered 1, 2, 3 and 5 on 2026-12-12 (deck shuffles then reveals the logo, 2 to 3 s, every start, logo only when joining by link); sound and two small points still open, see `PROJECT.md` 12b "Splash screen".

## Plan 9bt (4.5.0): the slap trap, smarter jokers, The Crafty One (`CODE.md` 9bt, `PROJECT.md` 12ao; APPROVED 2026-12-13)
- [x] Opus: 12 Dec recording analysed (slap trap, obvious missing suits, jokers, players); plan written.
- [x] User approved 9bt 2026-12-13 ("start coding it"); Schemer early jokers set to 0 (Opus's pick).
- [x] Haiku helper builds 9bt (A to G), BUILT 2026-12-13, not committed (4.5.0 in `package.json`; checks in the DEVLOG entry).
- [x] Opus review, full checks, test build 4.5.0 published (2026-12-13).
- [x] User phone test ("It's fine push it"); committed and pushed 4.5.0 to main (2026-12-13).
- [ ] `testbed/style_check.py` is out of date since 4.2.0 (looks for `.style-row`): separate fix if wanted.

## Plan 9bu (4.6.0): styles re-tuned from every recording; hopeless last two (`CODE.md` 9bu, `PROJECT.md` 12ap; ON HOLD until more rounds are recorded)
- [x] Opus: all six tagged recordings analysed per person; styles compared with the data; first 600-game arena run with the new numbers (2026-12-14).
- [x] User answered 12ap (2026-12-14): Deal again unchanged; new Schemer and Wildcard lines OK. No coding yet.
- [x] 14 Dec game added as `testbed/recordings/2026-12-14.json` and checked against the current (4.5.0) style numbers (2026-12-14, DEVLOG): no change indicated by this one game.
- [ ] More recorded games; then Opus re-runs the numbers and head-to-head arena and updates 9bu.
- [ ] User: approve the build.
- [ ] Haiku helper builds 9bu (A to E).
- [ ] Opus review, arena gates (9bu.D.3), full checks, test build 4.6.0.
- [ ] User phone test, then push.

## Plan 9bw (5.0.0 to 5.2.0): splash, raised logos, game animations (`CODE.md` 9bw, `PROJECT.md` 12aq)
- [x] Concepts made and approved by the user 2026-12-15 (`design/animations/`).
- [x] Opus: plan written 2026-12-15.
- [x] User approved the plan and the two picks in `PROJECT.md` 12aq (2026-12-15).
- [x] Menu and deal concept approved by the user 2026-12-15 13:26; added to the plan as 9bw.K to O.
- [x] Build 1 (5.0.0), slice 1: effects layer, raised logos, splash (9bw.A to C). Built 2026-12-15 (Haiku), checks in DEVLOG.
- [x] Build 1 (5.0.0), slice 2: menu transitions, style wipe, card sweep, shuffle and deal, Settings header gap (9bw.K to O). Built 2026-12-15; phone-tested by the user (fixes: splash flash, Deal all sound) and pushed as 5.0.0. Multiplayer not yet tested on phones.
- [x] 5.0.1 (user 2026-12-15): menu logo no longer cut off; main menu fits on one screen; new menu buttons (icons, counts), Settings / Rules / Exit row; "Single player"; fix: the logo vanished after changing style back and forth.
- [x] Build 2 (5.1.0), 9bw.D to G (full or short pace, normal cards, slap, joker). Built 2026-12-15 (Haiku); fixes 9bw.P, Q, R; phone-tested by the user and pushed as 5.1.3.
- [x] 9bw.P (5.1.1) build 2 fixes from the phone test: slap card in front of the burst, slap auto-close on one phone after 2.5 s (user picked B), short joker not cut off, normal card like the concept, host keeps cards on a tie vote. Plan by Opus 2026-12-15, approved 16:12. Built 2026-12-15 (Haiku) as 5.1.1, not pushed; checks in DEVLOG; phone test still to do.
- [x] 9bw.Q (5.1.2) more build 2 fixes from the 5.1.1 phone test: slap before "Tap to see the results", slap words under the burst, short burst size, Stats sheet one size, shuffle under pop-ups, slap words not loose over sheets, every slap 15% bigger. Plan by Opus 2026-12-15, approved 16:55. Built 2026-12-15 (Haiku) as 5.1.2, not pushed; checks in DEVLOG; phone test still to do (phone checklist 9bw.Q item 7).
- [x] 9bw.R (5.1.3) joker end flash: show the real joker as the scene ends; measure trick cards by their own size, not the turned outline. Plan by Opus 2026-12-15, approved 17:24. Built 2026-12-15 (Haiku) as 5.1.3, not pushed; checks in DEVLOG; phone test still to do (9bw.R item 4).
- [ ] 9bw open: Bangers licence file (OFL) to copy into `src/ui/fonts/`; Carry on shuffle (plan says it should, the game does not reshuffle); "Show all pop-ups" scene buttons (later build); multiplayer phone test of 5.0.0 (two phones: shuffle and deal in step, join link short opening, sweep on leaving).
- [ ] Build 2 (5.1.0): normal card, slap, joker.
- [x] Build 3 (5.2.0): Ultimate Round, winner, last place (9bw.H, 9bw.S items 1 to 9) and the Stats scroll fix (9bw.S item 11). Built 2026-12-15 (Haiku) as 5.2.0, pushed to main in 5.2.3, 2026-12-16; checks in DEVLOG; phone checklist (9bw.S item 10) still to do.
- [x] Fixes 9bw.T and 9bw.U to build 3 (5.2.0, still 5.2.0; pushed to main in 5.2.3, 2026-12-16): last place words dark on cream pills, words after the PATHETIC!!! stamp, landscape gaps, last place depth, Settings and Rules buttons under the intro and winner, test button hold 3.2 s; menu music starts when the opening ends (no tap where the browser allows it), a style change keeps the Settings switches and bars, the menu logo comes back after the browser drops its canvases. Built 2026-12-16 (Haiku); checks in DEVLOG; phone checklist 9bw.U item 5 and 9bw.S item 10 still to do.
- [x] 9bw.V and 9bw.W (5.2.1, pushed to main in 5.2.3, 2026-12-16): every slap short (no slap pop-up; reduced motion keeps the boxed one for 2.5 s); round end order: last place over the table, the winner over the table, then the tap (no tap in quick play); last place closes by itself after 3.5 s with no "Tap anywhere"; Skip shows the new last place; a sheet closes for last place; the Ultimate Round intro before "New seats" and the dealer pick. 9bw.W: quick play fixed at round end, a host move-on drops the round-end pop-ups, the Last trick sheet closes, each real-game part of fx_check has a 120 s limit. Phone test not done.
- [x] 9bw.X (5.2.2, pushed to main in 5.2.3, 2026-12-16): a slap no longer comes over an open Stats sheet (the out-of-round sheets sit in the frame's layer, above the scene canvas); last place shows the loser's name big with "IS PATHETIC!!!" under it, and the lines under it come in at 1.25 s. Browser check of the slap over a real Stats sheet not yet reached (the person must be out first); phone test needed.
- [x] 9bw.Y (5.2.3, pushed to main in 5.2.3, 2026-12-16): the pick-up panel is solid in every style, with a centred heading and full-width buttons (Forfeit under the pick-up one); HAHAHA! is a scene over the table (three HA! words, two jokers, small HA!s, see-through line on the cream pill at cy + 52, timer and who's-done row), also over an open sheet (dim 0.86, canvas z 34); the loser's pick-up panel waits until it closes; test button and `__pubbyFx.haha(line, sheet)`. Checks in DEVLOG; phone test not done yet.
- [ ] Live test of 5.2.3: Nearby and Online with friends (last place, winner, HAHAHA!, Ultimate intro in step on every phone); menu music without a tap from the home-screen app; the logo after a long time in the background.
- [ ] `fx_check.py`: the parts that wait for a random game (Stats sheet, Skip, Ultimate, slaps) run out of time: start them from a saved game. Also: expect four test buttons; wait for the "You came 1st!" pop-up to close before the Stats-under-a-slap pictures; make `run_checks.py` build with `PUBBY_TEST=1`.
- [x] 9bx (5.3.0, built by Haiku 2026-12-16, pushed to main in 5.3.1, 2026-12-16): "Tap to start" in the opening when the sound is still blocked (Samsung Internet). Rise, wait, tap-to-slide, with 9bx.F fixes. Phone test passed (user 19:33).
- [x] 9bx.G (5.3.1, built by Haiku 2026-12-16, pushed to main in 5.3.1, 2026-12-16): "Tap to start" always in the long opening (music on or off, sound blocked or not); the opening is kept through a resize or a hidden page (the logo lands on the real place); the picture wait is 4 s. Checks in DEVLOG. Phone test passed (user 19:33).
- [ ] `playthrough.py` waits for a "New game" button that is no longer there (fails on 5.1.3 too): update it.
