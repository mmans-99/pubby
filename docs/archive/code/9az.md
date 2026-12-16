## 9az. Two kinds of computer player: Classic and Like people (from the recordings), with a switch in Settings (BUILT 3.7.0 by Haiku on 2026-11-26, on main as dbcb0c7; PLAN by Opus, user 2026-11-25 11:13 to 11:17; spec `PROJECT.md` 12ac; written for Haiku; target **3.7.0**, built after 9ay 3.6.0; APPROVED 11:17 "push all the plan")

**User:** "Have two sets of AI. One that is as it is, and one more dynamic based on the recordings. Have a switch on settings to choose." **Opus reading:** "as it is" = the computer players as they will be after 3.6.0 (the fixes the user asked for in 9ay, such as pick-up, forfeit and refusals, are in both). If the user meant the computers exactly as in 3.3.1, the switch still works the same way: Classic simply leaves out the 9ay.D to 9ay.H parts too (one flag, `style === 'classic'`); ask before building only if the user says so.

### 9az.1 The switch
1. **Settings** (the ☰ Settings / Sound sheet, beside the AI recordings switch): a row "Computer players" with two choices, **Classic** and **Like people**. Short line under it: "Like people: plays like the people in your recorded games." Default **Classic** (nothing changes until it is switched).
2. Saved on the phone with the sound settings (`src/audio/settings.ts` or a new key in the same store; it must survive version updates like the other settings).
3. **Who decides in a network game:** the host's phone runs the computer players, so the host's setting is used. The lobby settings summary (`netlobby.ts` `settingsSummary`) shows "Computers: Like people" so guests know. A setting change mid-game applies from the next round.
4. **Saved games** store the style at game start (`SavedGame.aiStyle`, default `'classic'` for old saves) so Carry on plays the same way.
5. Easy stays a beginner in both styles: the Like people changes apply to Normal and Hard only (Easy may use 9az.2 items 5 and 6, which are about manners, not skill).

### 9az.2 What "Like people" changes (each a small, separate rule, all tuning in `PEOPLE_TUNING` in a new `src/ai/people.ts`; numbers from the recordings analysis, project doc `claude/pubby-recordings-analysis-2026-11-24.md`)
1. **Mixed leads.** When the chosen lead suit's risk is low (`leadRisk < 0.2`) and I hold 3+ cards of it, with chance `midLead` 0.15 lead a middle card instead of the highest or lowest (people 16%, computers 5%). Never when it raises the slap risk above 0.2. Hard: only among cards within the 9at.4 close-choice margin.
2. **Gang up on the leader.** In close choices (same margin as grudges), prefer hurting the player with the best game score or the fewest cards, as well as the rival (weight `leaderPile` 0.5 of the rival weight).
3. **Joker as an escape.** Prefer playing a joker while I hold 3+ cards when every lead I have is risky (all suits' lead risk > 0.4), instead of keeping it for the end (people: 16 of 29 jokers led with 3+ cards).
4. **Personalities from real players.** Three new personas, picked at random per computer per game, next to the old four:
   - *Bold*: leads high early and often, refuses asks from players it slaps (like seat P3 in the long game).
   - *Chancer*: asks for cards more (gate chance × 1.5), mixes leads more (`midLead` 0.25).
   - *Quick quitter*: forfeits a bad last two sooner (9ay.E bars × 1.5).
   So a table of computers plays differently from game to game.
5. **Deal again like people.** People called 29 of 31 Deal again votes. With a weak hand (`handDanger` in the top 25% of deals), call it with chance 0.35, and vote yes on others' calls with chance 0.6 when my hand is below average (Classic: as now).
6. **Watching.** Agree to every watch request except from a rival (grudge ≥ 2): then refuse with chance 0.5 (Classic: as now, 0.75 agree).
7. **Human timing from the recordings.** The 3.5.0 think times are scaled so the median is about 2.0 s and the 90th percentile about 5.7 s for Normal and Hard (the people's numbers), still capped at 4 s for forced plays and 6 s otherwise. Fast forward and Skip as now.

### 9az.3 The recordings stats script (used for tuning now and later)
1. `testbed/recording_stats.py <file.txt>`: reads an AI recordings file (one or many games), rebuilds each round's hands from the public log (as Opus did on 2026-11-25: cards played, slap pick-ups, takes; cards that moved in a take marked uncertain), and prints, per kind (person / computer): lead high / low / middle, early-trick high leads, follow choice, slap card, think time median and p90, ask trick and sizes, refusals with grudge context, forfeits, final-two choices, flush-out spots, Deal again calls, watch answers.
2. `--json` writes the same numbers to a file. `testbed/ai_arena.ts --people-from stats.json` builds the arena's people seats from those numbers (lead mix, ask timing, refusal rate, forfeit rule), so both styles are tested against seats that play like the user's group.
3. Each new recordings file the user shares can be run through it; the DEVLOG records the numbers and any `PEOPLE_TUNING` change.

### 9az.4 Tests and bars
- Unit tests for every rule in 9az.2 (fires / does not fire), the setting (saved, read, default Classic, old saves load as Classic), the host's style used in network games, and Easy unchanged.
- Fair play: `tests/ai/fairplay.test.ts` runs both styles.
- Arena 2000 games, 5 seats, people seats from `--people-from` (the 2026-11-24 file): Like people not worse than Classic by more than 0.03 average place (it may trade a little strength for being harder to read); report how often each style is slapped and how often each comes last. Classic's results must equal 3.6.0 for the same seed (golden check).
- `recording_stats.py` on the 2026-11-24 file gives the numbers in the project doc (people: lead middle about 16%, think median about 2.0 s, 33 asks, 4 refusals).
- Speed budget as 9at.1.

### 9az.5 Version and docs
3.7.0. `PROJECT.md` 12ac and section 12c (computer players) get the two styles; quick rules: one line under computer players. Test build before push.

### 9az.6 Phone checklist
1. Settings: "Computer players" shows Classic and Like people; the choice is kept after closing the app and after an update.
2. Single player on Like people, 3 Normal or Hard computers, a few rounds: they sometimes lead a middle card, call Deal again now and then, think about as long as a person, and play differently from game to game.
3. Switch to Classic: they play as in 3.6.0.
4. Online as host on Like people: the lobby shows "Computers: Like people"; a guest sees the same behaviour.
5. Carry on a saved game: it keeps the style it started with.

### 9az.7 How Haiku builds everything (user 11:17: "Haiku does it all at once")
One fresh chat, in order: 9ay 3.3.2 → 9at.3 3.4.0 → 9at.4 3.5.0 (with 9ay.F) → 9ay 3.6.0 → 9az 3.7.0. Each build as 9at.5 (code, tests, checks, five MD files, local commit, DEVLOG numbers; a failed arena bar after two tuning tries is noted and the build carries on). One test link at the end with both phone checklists (9ay.J, 9az.6). Push to `main` only on "push".

### 9az.8 Built notes (3.7.0, 2026-11-26)
- **Built:** Settings row "Computer players: Classic / Like people" (`src/ui/sound.ts`); style in `src/ai/style.ts` (`pubby.ai.style.v1`, default Classic); saved with each game (`BotsInfo.style`); sent in the lobby (`src/net/lobby.ts`; host's choice shown as "Computers: …"); rules in `src/ai/people.ts` (`PEOPLE_TUNING`, per-size danger tables for Deal again); personalities bold, chancer, quitter in `src/ai/persona.ts`; think-time stretch for Like people (`thinkMs(…, people)`).
- **Deviation:** the style change applies from the next game, not the next round (a game in progress keeps its style).
- **Checks:** `npm run check` OK; `npm test` 789 of 789; `testbed/style_check.py` 6 of 6 (earlier run); `testbed/solo_check.py` 37 of 37 for Classic and for Like people, run over http (see the harness note).
- **Arena** (2000 games each, 5 players, Normal and Hard, 3 rounds, seed 1, rotated seats), Classic then Like people: average place Normal 3.080 → 3.072 (−0.008), Hard 2.880 → 2.893 (+0.013), both inside the 0.03 bar. Last place Normal 24.3% → 24.4%, Hard 13.6% → 13.4%. Forfeits per last-two round Normal 0.275 → 0.269, Hard 0.203 → 0.205. Asks per computer round Normal 0.007 → 0.005, Hard 0.163 → 0.166. Refused or crashed moves: 0.
- **Think time (arena, average / p95):** Classic Normal 1.42 s / 2.27 s, Hard 1.32 s / 3.09 s. Like people Normal 2.57 s / 5.34 s, Hard 2.39 s / 6.00 s (at the 6 s cap). The calibration targeted a median near 2 s on a model mix, so the averages run higher. Judge the pace on a phone (9az.6 item 2).
- **Golden check:** Classic against the 3.6.1 build (200 games, seed 1, rotated) is identical on every decision-based figure. Only `decisionTime` differs, and that is measured CPU time on this machine.
- **Calibration caveat:** the Like people numbers were fitted to the recordings and a model mix. The group's own games are not on this machine.
- **Harness note:** `testbed/solo_check.py` now reads `PUBBY_URL` (default: the file path to `dist/index.html`) and waits up to 10 s for the Carry on button after reload. Over `file://` the reload step failed in several runs: saved data was present just before reload and only the style key was there after it. No app code clears storage that I could find, and the Chromium cause is not confirmed. Over `http://` (serve `dist/` with `python3 -m http.server`) every run passed. Use the http run as the reliable check. A background arena on this 2-core machine also made real-time browser checks time out, so run them on an idle machine.
- **Deferred:** `testbed/recording_stats.py` and arena `--people-from` (need the 2026-11-24 recordings file; now in `testbed/recordings/`, built in 9bb.E). Slapped-rate reporting.
- **Still open:** phone checklist 9az.6 (not yet run on a phone). The combined test build for all five plans (9ay, 9at, 9au) is not made here; only 9az is built.
