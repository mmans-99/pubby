## 9bf. Attitude: grudges, payback and taunts (PLAN, Opus, user 2026-12-02 00:30; spec `PROJECT.md` 12ah; written for Haiku; target **3.9.0**, after 9be; APPROVED 2026-12-02 00:37 with the changes below)

**User:** "make it more dynamic in grudges and antagonising. If it slaps someone make it call them a loser, or taunt them more. If it gets slapped by someone it tries to screw them over later, and makes them deal if it wins. Act all arrogant when winning, sore loser when losing."

**Now (3.8.0):** grudges come from slaps on me (+1), refusals (+2) and takes of my last cards (+0.5), fading ×0.7 each round (`src/ai/grudge.ts`). The rival is the top grudge if ≥ 2. Effects: Normal leads into the rival's strong suit between close options; Hard tie-breaks within 0.05; take refusals; rival lines ("Payback, {name}!!") at chance 0.4 + 0.1 × grudge. The winner's dealer pick is weighted to whoever is ahead (`chooseDealer`), never the rival. Reactions: `src/ai/react.ts`. Phrases: `src/content/catch-phrases.md`, "Computer players only" section.

### 9bf.A Mood (`src/ai/grudge.ts`, new `moodOf`)
1. `moodOf(session, me): 'cocky' | 'sore' | 'level'`, from public scores and the last round only.
   - **cocky:** I won the last round, or I am first on points (alone) with 2 or more rounds played.
   - **sore:** I lost the last round, or I am last on points with 2 or more rounds played.
   - **level:** anything else. If both cocky and sore apply, the last round decides.
2. Easy uses mood for lines only; Normal and Hard use it for lines and for 9bf.C item 4.

### 9bf.B Taunts (`src/ai/react.ts`, `src/content/catch-phrases.md`)
1. New lines at the end of the "Computer players only" list. Append only: earlier lines keep their numbers, so phones on the same version agree. Lines with `{name}` use the existing rival-name mechanism (`fillRivalName`, the reaction carries the player id). Extend it to carry any one target player, not only the rival.
   - **I slap a person:** "Loser!!", "Pick them up, loser!!", "Get slapped, {name}!!", "Too easy, {name}!!", "Sit down, {name}!!"
   - **Cocky** (I go out first, win a round, or slap while cocky): "Too good!!", "Bow down!!", "Learn from the best!!", "Easy game!!", "Is that all you've got?!", "Read it and weep!!"
   - **Sore** (I am slapped, pick up or lose a round while sore): "This game is broken!!", "You all cheated!!", "I wasn't even trying!!", "Lucky, {name}. Pure luck.", "Shuffle properly next time!!", "Whatever!!"
   - **Slapped by someone (grudge starts):** "You'll pay for that, {name}!!", "I won't forget that, {name}", "Big mistake, {name}!!"
   - **Making the rival deal (9bf.C item 3):** "Your turn to deal, {name}!!", "Deal, {name}. Chop chop!!"
2. Chances: slap on a person 0.6 × reactRate (was 1.5 × rate on four lines). Cocky or sore lines replace the normal line with chance 0.5 when the mood matches. Rival lines as now (0.4 + 0.1 × grudge, max 0.8).
3. **No spam:** at most one line per computer per 5 s (the existing `lastReact`), and at most 2 computer lines per trick across all computers. Reactions off in setup still turns all of it off.
4. The windup personality gets 1.3 × these chances (max 0.9).

### 9bf.C Payback in play (Normal and Hard, both styles; public information only)
1. **Grudges last longer:** fade 0.85 per round (was 0.7). Slap on me +1 as now; a slap that makes me pick up 4 or more cards +1.5.
2. **Close choices lean harder:** when the rival is a person, the close margin grows with grudge: `0.05 + 0.02 × grudge`, max 0.12 (Normal lead choice and Hard search tie-break).
3. **The rival deals:** as round winner, `chooseDealer` picks the rival (any rival, grudge ≥ 2) with chance 0.7, otherwise as now, and says a 9bf.B "deal" line. In 54-card games the dealer is usually dealt one card fewer; the user knows and wants this anyway (2026-12-02 00:37).
4. **Attack leads aimed at the rival:** Like people's attack lead (9bb.C) is taken with chance `attackLead × (1 + 0.5 × grudge)` (max 0.5) when the player likely to be slapped is the rival. Classic gets an attack lead only at the rival, only with grudge ≥ 3, at chance 0.15, with the same conditions (a person between me and the void player likely to hold a higher card).
5. **Refusing the rival:** `refuseHasReason` treats grudge ≥ 2 as a reason (was `rivalAt` and other rules: check and keep the existing ones). Refuse chance 0.5 + 0.1 × grudge, max 0.8. While sore, +0.1.
6. **Mood never changes votes or card play** (user 2026-12-02 00:37: votes depend only on the cards). Mood is for lines only.
7. Fair play: grudges and mood use only public events (slaps, takes, scores, places). The fair-play tests must still pass.

### 9bf.D Tests
- `tests/ai/grudge.test.ts`: new fade and pick-up weights; `moodOf` cases (won last round, first alone on points, last on points, both).
- `tests/ai/react.test.ts`: each new line group fires on its event; `{name}` filled; the 5 s and 2-per-trick caps; reactions-off gives none; the phrase list is only appended (the old indexes are unchanged).
- `tests/ai/dealer.test.ts`: rival chosen about 70% over 1000 seeds; no rival means as before.
- Arena (9bh.D): one 600-game run for 9bf.C, report only.

### 9bf.E Version, docs, test build
Version **3.9.0**. The five MD files. `PROJECT.md` 12ah. Test build (single player). Phone checklist:
1. Get slapped by the computer: it says a slap line, sometimes with your name.
2. Slap it a few times: it says a grudge line, then later its rival lines appear and it picks you to deal when it wins.
3. When it is winning on points it brags; when it is last it complains.
4. Never more than two computer lines in one trick.

### 9bf built notes (3.9.0, Haiku, 2026-12-03)
- `src/ai/grudge.ts`: `GRUDGE_TUNING.fade` 0.85 (was 0.7); a slap on me that picks up 4 or more adds `slapBig` 1.5 (`bigPickup` 4); `moodOf(session, me)` (9bf.A). "Two or more rounds played" counts `session.rounds.length`, and points count only from that point. The last round decides when both moods apply.
- `src/ai/react.ts`: new `attitudeFor` (9bf.B). Slap on a person: 0.6 × reactRate, taking the old 1.5 × rate "You got slapped" / "Take my cards!" pool with the new "I slap a person" lines; `reactionFor` no longer answers a slap on a person, or a person's slap on me. Grudge start: 0.5 × rate. Cocky (win the round, go out first, slap while cocky) and sore (lose the round, pick up, slapped while sore): 0.5 replacement. Deal line: the rival I made deal, chance 1. `{name}` lines name a person only; with no person they are left out of the pool.
- `src/ui/bots.ts` `reactTo`: order is rival line, then `attitudeFor`, then `reactionFor`. At most 2 computer lines per trick (`trickLines`, reset on `trickResolved` and `roundStarted`). The existing 5 s per computer player gap and `REACT_PER_EVENT` still apply.
- Phrases: 22 new lines appended to the end of the "Computer players only" list. Nothing moved, so phone indexes still match.
- Payback (9bf.C), `src/ai/moves.ts`: `CardContext` gets `rivalGrudge` and `rivalMargin` (0.05 + 0.02 × grudge, max 0.12, when the rival is a person; else 0.05). Used in `rivalLeadChoice` and the Normal and Like people close-choice rules. Attack lead: Like people uses attackLead chance × (1 + 0.5 × grudge), max 0.5, when the player likely slapped is the rival; Classic attacks only the rival, with grudge 3 or more, at 0.15 (`attackLead(..., classic)`). `refuseChance`: max(personality chance, 0.5 + 0.1 × grudge) with grudge, +0.1 while sore, max 0.8. Read as: grudge against the asker. `chooseDealer(seen, rng, grudges)`: as round winner, the rival (grudge at least 2) deals with chance 0.7; otherwise the weighted pick as before (so about 85% in total). Easy gets `{}`.
- Mood never changes votes or card play (plan rule 6). Mood reads only public scores and rounds.
- Fair play: grudges, mood and rival use public events (slaps, takes, scores, dealer), so the fair-play tests are unchanged and pass.
- Tests: `tests/ai/attitude.test.ts` (new, 14); `tests/ai/react.test.ts` (2 tests moved to `attitudeFor`, 1 added). All 854 fast tests pass.
- Browser checks (`run_checks.py --since origin/main`): solo 37 of 37, lobby 73 of 73, netgame 97, netvotes 31, online 81, offline 20, sound 44, back 14, tablet 155 (alone), playthrough 53 (after one fix: `testbed/playthrough.py` now clicks the "Joker rule" toggle by text; 3.8.0's seating switches made `label.toggle` ambiguous). drawer_check failed once (the sheet's scroll after a redraw, timing) and passed on re-run 9 of 9.
- Arena (9bh.D, report only): see DEVLOG 2026-12-03.
