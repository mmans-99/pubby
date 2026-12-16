## 9bb. Like people, closer to the recordings, and a clear Classic / Like people switch (PLAN, Opus, user 2026-11-26 14:53 "write them up for Haiku"; written for Haiku; target **3.7.1**, after 9az 3.7.0)

**Why:** the hands rebuilt from all 7 recorded games (project doc `claude/pubby-recordings-analysis-2026-11-26.md`, sections 3, 4 and 6) show three things people do that Like people (3.7.0) does not. The Settings switch also shows the wrong choice as picked: `.seg-btn.on` is cream on the cream sheet, so the chosen button looks blank and the other one looks like a filled button (user screenshot 14:52: Like people was on but Classic looked selected).

No game rule changes. Classic must stay exactly as 3.7.0 (golden check). Easy unchanged in both styles. All new numbers go in `PEOPLE_TUNING` (`src/ai/people.ts`), each rule a small pure function there with its own unit tests, like `leadsFromMiddle`.

### 9bb.A Clear switch (Settings › Computer players, `src/ui/sound.ts` `styleRow`, `src/ui/styles.css`)
1. Inside `.sheet` only (the dark-felt `.seg` uses elsewhere stay as they are): `.sheet .seg-btn` = outlined, `border: 2px solid var(--muted)` style grey, transparent background, ink text; `.sheet .seg-btn.on` = filled table green (`var(--felt)` or the green used by the effects slider), cream text, plus a small check line icon before the label (same line-icon set as the rest of the UI, no emoji).
2. Add `aria-pressed="true|false"` to each choice.
3. The line under the title follows the choice: Classic → "Classic: steady, the same as before."; Like people → "Like people: plays like the people in your recorded games." Redraw on tap (already `update({})`).
4. Equal widths for both buttons (`flex: 1; max-width: 180px`) so neither looks bigger.
5. Check with a screenshot in `testbed/style_check.py` (add a step: pick each choice, assert the `.on` button's computed background differs from the sheet background and the other button's).

### 9bb.B Ask later and with smaller hands (Like people, Normal and Hard; `chooseTakeAsk` in `src/ai/moves.ts`)
Recordings: people ask at a median of 5 cards in hand and trick 18; computers at 9 cards and trick 12.5. 8 of 10 computer targets held 1 or 2 cards; people's held about 2.
1. New `peopleAskReady(handLen, trick, gate)` in `people.ts`: true when `handLen <= askMaxCards` (6) and `trick >= gate + askLateBy` (`askLateBy` 4). Used only when `isPeoplePlay`; it is added on top of the existing stuck test, gap rules and `askForHelp` gain test (it can only make asks rarer and later, never add new ones).
2. Keep the Chancer's `askChanceMult` (it asks a little more once ready); it applies only after `peopleAskReady` passes.
3. Target: in `askForHelp`, for Like people the 1-to-2-card `leadBonus` stays; no other change.
4. Stuck test note: the current stuck test needs 8+ cards for the "far behind" branch. For Like people, accept the "slapped twice by one player" branch only (the small-hand branch can't hold with `askMaxCards` 6). Write this as `stuck = isPeople ? slappedTwice && m.pickups >= 3 : (current rule)`.
5. Report in the arena: median hand size and trick of computer asks, per style.

### 9bb.C Attack leads into a known missing suit (Like people, Normal and Hard; lead choice in `src/ai/moves.ts`)
Recordings: people led into a suit someone is known to be missing (shown by a slap, not picked up since) 13% of their leads, mostly their lowest card of the suit; in 34% of those slaps the slap landed on another player who had played higher. Computers did it 6% of the time and took the slap themselves 18 of 20 times. Rule 12r stops Classic from switching into such a suit; keep 12r for Classic.
1. New `attackLead(...)` in `people.ts`, tried before the normal lead choice when `isPeoplePlay`:
   - There is a suit S I hold that a player Z (still holding cards) is known to be missing (`knownSlap`).
   - At least one player who plays after me and before Z in this trick is likely to hold a card of S above my lowest S card: `pHigherW(deals, p, S, myLowest.rank) >= attackHigherChance` (0.5), using the same weighted deals as the lead search (only what this seat can see: fair play).
   - I am not the player most at risk: I hold at least `attackMinCards` (3) cards.
   - Then, with chance `attackLead` (0.12; Chancer 0.2, Bold 0.15), lead my lowest card of S.
2. Never in the last two (only two players, so the slap always lands on the leader or the other player and the attack makes no sense), never with a joker.
3. Fair-play test: the rule must give the same choice when hidden hands are swapped between unseen players with the same public history.
4. Report in the arena: attack leads per 100 leads and the share whose slap landed on someone other than the attacker (target: about 10 per 100, and well above the 10% computers got).

### 9bb.D Middle leads later in a round (Like people, `leadsFromMiddle`)
Recordings: people lead from the middle 14 to 18% overall, but 27 to 30% on later leads holding 3+ of the suit. 3.7.0 uses a flat 0.15.
1. `leadsFromMiddle` takes the trick number: from trick `midLateFrom` (8) on, chance `midLeadLate` 0.27 (Chancer 0.35); before it, 0.15 as now (Chancer 0.25).
2. Report the middle-lead share early and late in the arena per style.

### 9bb.E Recording stats script, now that the recordings are in the repo (9az.3, deferred in 3.7.0)
The user's anonymous recordings (players are P1 to P5, no names) are now kept in `testbed/recordings/` (`2026-11-26.json` holds all 7 games so far, including the 4 from 2026-11-24). Add new files there as they come.
1. Build `testbed/recording_stats.py` as 9az.3 (rebuild hands backwards from the public log as in the project doc section 2: a card's dealt owner is whoever first played it; slap pick-ups, takes and the waste pile move cards; voids narrow takes; unplayed cards belong to the loser; check against `dealComplete` hand sizes; leave out decisions by a seat with unresolved cards). It must print, per kind, the numbers in project doc sections 3, 4 and 6: lead high / low / middle (early and late), follow choices, slap card, jokers led with 3+ cards, asks (hand size, trick, target size), forfeits, attack leads and where their slaps landed, missing-suit results. Acceptance: on `2026-11-26.json` it gives the doc's numbers within 2 points (97% of cards placed, 62 rounds match sizes).
2. `--json out.json` and arena `--people-from out.json` (9az.3 item 2).
3. Then use the people seats from the stats file for the 9bb.F arena.

### 9bb.F Tests and bars
- Unit tests for each new function (fires / does not fire, each personality), `aria-pressed`, the sheet colours (DOM test).
- Golden: Classic identical to 3.7.0 for the same seed (200 games, rotated).
- Arena, 2000 games, 5 seats, rotated, Normal and Hard, people seats from `--people-from` if 9bb.E is done (else the usual seats; say which): Like people not worse than Classic by more than 0.03 average place. Report the numbers asked for in B.5, C.4 and D.2, and 0 refused or crashed moves. A failed bar after two tuning tries is noted in DEVLOG and the build carries on (as 9at.5).
- `npm run check`, `npm test`, `npm run build`, `testbed/style_check.py`, `testbed/solo_check.py` over http for both styles, `testbed/flash_check.py`.

### 9bb.G Version, docs, test build
3.7.1. `PROJECT.md` 12ad. Five MD files. Test build (single player is enough: both styles) before the push; push to `main` only on "push".

**9bb built notes (2026-11-26, Haiku, 3.7.1):** A to D built; golden (Classic = HEAD on 200 games) matches. Bars with two people seats (bot code, `--people 2 --people-style mixed`, 2000 games, rotated): Normal Like people − Classic = −0.001, Hard −0.004; both pass (0.03). Rates not reached: middle leads 3.6% early and 7.8% later (Normal); attack leads 2.7 and 1.2 per 100 leads (Normal, Hard); Hard asks 0.055 per computer round vs 0.326 Classic. E (`recording_stats.py`) not built. Deviations: sheet CSS scoped to `.sheet .style-row`; the people-seat runs use bot code, not the recordings file. See DEVLOG 3.7.1.

### 9bb.H Phone checklist
1. Settings › Computer players: the chosen one is clearly filled green with a check; the other is an outline. The line under it changes with the choice.
2. Like people, 3 Normal or Hard computers, a few rounds: computers ask for cards later and with smaller hands than before; now and then one leads a low card into a suit someone is known to be missing.
3. Classic plays as in 3.7.0.
