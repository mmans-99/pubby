### 9bm Play styles: computer players that play like real people (on branch `play-styles` 2026-12-12, not on main; PLAN, Opus 2026-12-11; `PROJECT.md` 12ak; target **4.1.0**; written for a Haiku helper; APPROVED by the user 2026-12-12; BUILT by Haiku 2026-12-12, not pushed, see the DEVLOG entry "Haiku, build of plan 9bm"; 9bm.G watch-roll finaliser added 2026-12-12 (Opus review), `npm test` 891 pass, 0 fail, 13 skipped; STYLE_HABIT stays 0.35)

**What:** Settings › Computer players gets a third choice, **Styles**. With it on, each computer player in setup gets a play style (or Random style) instead of a level. A style copies one player from the recordings, habits and skill. Four styles: **The Schemer**, **The Speedster**, **The Folder**, **The Tortoise**. The numbers below come from the recordings (`PROJECT.md` 12ak, "Data used"; one-off scripts, not in the repo). **No real names anywhere in the code, tests or UI.**

**How it works:** a styled computer is a **Like people** computer at the style's base level, plus a thin **style layer** that may change some of its choices with fixed chances. The layer only reads what the seat may see (`seen.view`, `Memory`, its own hand), the same as every other AI rule, so the fair-play test must still pass.

#### 9bm.A Style data: `src/ai/playstyles.ts` (new, pure)

```ts
export type PlayStyleId = 'schemer' | 'speedster' | 'folder' | 'tortoise';
export type PlayStyleChoice = PlayStyleId | 'random';
export interface PlayStyle {
  readonly id: PlayStyleId;
  readonly name: string;          // shown in setup and the lobby
  readonly line: string;          // one line under the setup list
  readonly base: 'normal' | 'hard';
  readonly think: { lead: number; follow: number; slap: number }; // median ms, before the speed setting
  readonly leadHigh: { early: number; mid: number; late: number }; // share of leads J or higher
  readonly leadLow: number;       // share of leads 6 or lower
  readonly voidSlip: number;      // chance to lead into a suit someone is known to be missing (mistake)
  readonly overTop: number;       // chance to go over the top card when someone after is known void (mistake)
  readonly slapHigh: number;      // chance to slap with my highest card (in place of the engine's slap card)
  readonly slapShort: number;     // chance to slap from my shortest suit instead (Schemer only)
  readonly jokerEarly: number;    // chance to play a joker on a risky lead with 9+ cards
  readonly askMaxCards: number;   // asks for cards with this many cards or fewer
  readonly watchChance: number;   // chance per round to ask to watch once out
  readonly agreeWatch: number;    // chance to let someone watch
  readonly dealYesK: number;      // Deal again vote line (B.6)
  readonly dealCallC: number;     // Deal again call line (B.6)
  readonly forfeitMore: boolean;  // Folder (B.7)
}
export const PLAY_STYLE_IDS: readonly PlayStyleId[] = ['schemer', 'speedster', 'folder', 'tortoise'];
export const STYLE_HABIT = 0.35;  // B.3
export const ASK_CHANCE_MULT = 2;  // B.5
```

| field | schemer | speedster | folder | tortoise |
|---|---|---|---|---|
| name | The Schemer | The Speedster | The Folder | The Tortoise |
| line | Watches hands, saves high cards for late, plays jokers early. | Fast, leads low, takes risks. | Gives up a lost round, likes Deal again, plays it safe. | Slow and careful, slaps with big cards. |
| base | hard | normal | normal | normal |
| think.lead / follow / slap (ms) | 3100 / 1600 / 1600 | 2000 / 1100 / 1100 | 3300 / 1600 / 1400 | 7000 / 2500 / 3200 |
| leadHigh early / mid / late | 0.34 / 0.15 / 0.14 | 0.31 / 0.15 / 0.10 | 0.25 / 0.19 / 0.09 | 0.16 / 0.14 / 0.10 |
| leadLow | 0.43 | 0.52 | 0.57 | 0.62 |
| voidSlip | 0.07 | 0.06 | 0.03 | 0.17 |
| overTop | 0.04 | 0.18 | 0 | 0.01 |
| slapHigh | 0 | 0.21 | 0.26 | 0.89 |
| slapShort | 0.09 | 0 | 0 | 0 |
| jokerEarly | 0.5 | 0 | 0 | 0.5 |
| askMaxCards | 12 | 9 | 10 | 10 |
| watchChance | 1.0 | 1.0 | 0.25 | 0.05 |
| agreeWatch | 0.59 | 0.88 | 1.0 | 0.94 |
| dealYesK | 0.70 | 0.89 | 1.38 | 1.42 |
| dealCallC | 0.52 | 0.68 | 1.00 | 1.00 |
| forfeitMore | false | false | true | false |

Where the numbers come from (for the comment at the top of the file): lead think = the recorded lead median less 0.6 s (the recorded computer's leads were about 0.6 s over its think time, from the trick animation); follow and slap = the recorded medians. voidSlip, overTop, slapHigh are the recorded rate less what Like people already does (Like people: void leads 6%, over the top 5%, highest-card slaps 81%). dealYesK and dealCallC were set by Opus (2026-12-12) from 20,000 seeded 10-card hands (5 players, jokers on) so the yes and call rates hit the targets in 9bm.E.1; the first values (0.1 to 0.7, 1.0 to 1.4) gave rates far too low. Export `playStyle(id)` and `resolvePlayStyle(choice, rng)` (Random → one of `PLAY_STYLE_IDS`, equal chances).

#### 9bm.B The style layer: `src/ai/stylelayer.ts` (new, pure; may import from `eval.ts`, `memory.ts`, `people.ts`, `playstyles.ts`, never the session logic)

1. **Persona:** `Persona` gets `play?: PlayStyleId`. A styled seat is `{ level: style.base, personality: 'counter', style: 'people', play: id }`. `'counter'` has neutral weights, so the personality adds nothing on top of the style.
2. **Memory:** add `startSize: number` (my hand size after the deal this round, set from `dealComplete.handSizes[me]`, 0 before). Rebuild (Carry on) gets it the same way.
3. **Card hook**, in `chooseCardDetail` after `chosen` is set, only when `persona.play` is set and `legal.length > 1`: `chosen = styleCard(seen, m, style, chosen, legalSet, ctx.risk ?? 0, rng)`. It always returns a card from `legalSet` (else the input). In order:
   - **Lead** (`v.ledSuit === null`). `n` = my cards (standard + jokers).
     1. *Early joker:* I hold a legal joker, `n >= 9`, `risk > 0.25` and `rng() < jokerEarly` → the joker.
     2. *Void slip:* `bad` = suits that some other player still holding cards (`cardCount > 0`) is known to be **out of**: suit `s` is in `bad` when `s` is in `m.voids[p]` for such a player `p`. If the engine's card is standard, its suit is not in `bad`, I hold a card of a `bad` suit, and `rng() < voidSlip` → my lowest card of the `bad` suit I hold most of (ties: `SUITS` order).
     3. *Lead habit:* only if the card is standard and `rng() < STYLE_HABIT`. Phase: `early` when `n >= 0.66 * m.startSize`, `late` when `n <= 4`, else `mid`. Draw `r = rng()`: `r < leadHigh[phase]` → high; `r < leadHigh[phase] + leadLow` → low; else middle. Inside the **engine's suit only**: high = my highest if its rank ≥ 11; low = my lowest if its rank ≤ 6; middle = the card ranked 7–10 nearest 8.5 (ties: the lower). No card fits → keep the engine's card.
   - **Follow** (I hold the led suit): *Over the top:* the engine's card is under the current top, some player in `yetToPlay(m, seen)` has the led suit in `m.voids`, and `rng() < overTop` → my highest card of the led suit.
   - **Slap** (I hold none of the led suit, I hold a standard card): `rng() < slapHigh` → my highest-ranked standard card (ties: the one from my shortest suit). Else `rng() < slapShort` → the highest card of my shortest suit, if that is not already the engine's card. Else keep.
4. **Timing:** `Decision` gets `move?: 'lead' | 'follow' | 'slap'`, set in `decide.ts` on the my-turn card branch (lead = `ledSuit === null`; follow = the card's suit is the led suit; else slap). `persona.ts` exports `styleThinkMs(median, speed, rng)`: `median × exp(0.55 × z)`, where `z` is a standard normal draw from `rng` (Box–Muller), clamped to 400 ms … min(4 × median, 20000), then × `SPEED_FACTOR[speed]`. In `bots.ts` `schedule`, when the seat has `play` and the decision has `move`, use `styleThinkMs(style.think[move], …)` in place of `thinkMs`. `minMs` still applies. All other decisions keep Like people timing. `TIMING_CAP_MS` does not cap styled card moves (the Tortoise is slow on purpose).
5. **Asks** (`chooseTakeAsk`): with `persona.play`, `peopleAskReady` uses `style.askMaxCards` (add an optional `maxCards` argument) and the chance is `min(1, ASK_CHANCE[level] × ASK_CHANCE_MULT)`.
6. **Deal again** (`chooseVote` reshuffle branch, `chooseCallVote`), with `persona.play`, replacing the other rules for that seat. `n` = my hand size, `avg = dangerAverage(n)`, `top = dangerTop(n)`, `d = handDanger(myHand)`. Vote yes when `d > avg − dealYesK × (top − avg)`. Call when `canCallReshuffle` and `d > avg + dealCallC × (top − avg)`. No random rolls.
7. **Forfeits, Folder only** (`forfeitMore`): in `chooseLastTwoForfeit` the chance is 1.0 (a proven-lost last two is always given up). In `chooseFinalTwo` the bar is `+ 0.15`.
8. **Watching** (`chooseWatch`): with `persona.play`, return null unless `watchRoll(me, m.round) < style.watchChance`. `watchRoll` = FNV-1a 32-bit hash of `` `${me}:${round}` `` ÷ 2³². This is deterministic, so Carry on gives the same answer. **Being watched** (`choosePeekAnswer`): with `persona.play`, accept when `rng() < style.agreeWatch` (no rival rule).
9. Nothing else changes for styled seats: swaps, final-two rollouts, take answers, reactions, the lock breaker and grudges are Like people's.

#### 9bm.C Settings and storage

1. `people.ts`: `AiStyle = 'classic' | 'people' | 'styles'`; `normalizeStyle` keeps `'styles'`; `AI_STYLES` gets it. `isPeoplePlay` is unchanged: styled seats carry `style: 'people'` in their persona.
2. `sound.ts` `styleRow`: a third button **Styles**, shown only when `PLAY_STYLE_IDS.length > 0` (always, in this build). `styleLine('styles')` = `'Styles: each computer plays like someone from your group. Pick a style for each in setup.'`. Check that the three buttons fit at 360 px wide; if not, the row wraps under the title (CSS only).
3. `storage.ts` `BotInfo` gets `play?: PlayStyleId`. `BotsInfo.style` may be `'styles'`. Old saves load as before.
4. `bots.ts` (line ~299): the seat persona is `{ ...seat, style: g.bots.style === 'styles' ? 'people' : g.bots.style }`, keeping `play` from the seat. A `'styles'` game seat without `play` (should not happen) plays as Like people.
5. Recording (`recording.ts`): a computer seat records `play` when set (`RecordedSeat.play?: string`), next to `level` and `style`. The format stays 1.

#### 9bm.D Setup screens

1. **Single player** (`solosetup.ts`), when `aiStyle() === 'styles'`:
   - Each computer row shows its name box and a **style chip** in place of the level chip. Labels: `Random style`, `The Schemer`, `The Speedster`, `The Folder`, `The Tortoise`. A tap moves to the next label in that order, back to Random. The seat state gets `play: PlayStyleChoice` (default `'random'`), kept when switching back and forth.
   - The All Easy / All Normal / All Hard / Mixed row is replaced by one chip, **All random**, which sets every seat to `'random'`.
   - The help line becomes `Tap a style to change it. Random picks one when the game starts. Two players can have the same style.`
   - Under it, one muted small line per style: `The Schemer: <line>` and so on.
   - Start: each seat's choice goes through `resolvePlayStyle` with the game's `rng`. `BotInfo = { level: style.base, personality: 'counter', play }`, and `bots.style = 'styles'`.
2. **Network lobby** (host, `netlobby.ts` / `net/lobby.ts`): `LobbySeat.bot` becomes `{ level: Level; play?: PlayStyleChoice }`. In Styles mode the host's computer row shows the same style chip in place of the three level buttons, and `addBot` starts with `play: 'random'`. Add `setBotPlay(lobby, id, play)`. Other phones' `chip-info` shows the style name (`Random style` before the start) in place of the level. The summary line says `Computers: Styles`. `readToJoiner` accepts `bot.play` (one of the five values; anything else is dropped). `botsForGame` resolves Random as in single player.
3. No new pop-ups. `flash_check.py` needs no new entry.

#### 9bm.E Checks

1. Unit tests, `tests/ai/playstyles.test.ts`:
   - **Legal:** for each style, 500 card decisions from the shared positions (`tests/ai/sharedgames.ts` or `position.ts`): every card is legal.
   - **Fair play:** add the four styles to `tests/ai/fairplay.test.ts`.
   - **Deal again:** 20,000 seeded random 10-card hands per style. The yes rate is within ±7 points of 53 / 57 / 68 / 69% (schemer / speedster / folder / tortoise), and the call rate within ±6 points of 26 / 23 / 18 / 18%. If a rate misses, **stop and report** (don't change K or C).
   - **Timing:** the median of 2000 `styleThinkMs` draws (Normal speed) is within 10% of each `think` value.
   - **Watching:** `watchRoll` is the same for the same input. Over rounds 1–2000 for seat `p3`, the share under `watchChance` is within ±5 points.
   - **Lead habit:** a hand-made lead position per band (high, low, middle), plus no change when no card fits.
   - `normalizeStyle('styles') === 'styles'`; an old save without `play` still loads.
2. `tests/ai/imports.test.ts` still passes (the layer doesn't import session logic).
3. **Browser:** extend `testbed/style_check.py`:
   - Settings shows three buttons; Styles can be chosen and is kept after a reload.
   - Single-player setup shows style chips and no level chips; a tap cycles the labels; All random resets them.
   - A started game's saved `bots.seats` all have `play`.
   - Styles off again: the level chips are back.
4. **Arena (report, not a gate):** add `--plays schemer,speedster,folder,tortoise`, which gives the first seats those styles (other seats are Like people Normal). Run once: `npx tsx testbed/ai_arena.ts --games 600 --players 5 --plays schemer,speedster,folder,tortoise --rotate`. Report per styled seat: average place; high-lead rate by phase; low-lead rate; slap-with-highest rate; over-the-top-in-danger rate; void-lead rate; median hand size when a joker is played; asks per round; forfeits per round. Put the figures next to the targets in `PROJECT.md` 12ak.
   - **One allowed re-tune:** if any style's overall high-lead or low-lead rate is more than 8 points off its target, set `STYLE_HABIT` to 0.6 and run once more. Report both runs. No other tuning.
   - **Skill order wanted:** Schemer best, then Speedster, with Folder and Tortoise last. Report it; it is not a gate.
5. Then the usual `CLAUDE.md` checks: `npm run check`, `npm test`, `testbed/run_checks.py --since origin/main`.

#### 9bm.F Version, docs, test build

- Version **4.1.0**.
- Update the five MD files: this section's status line, `PROJECT.md` 12ak (status plus the arena figures), `TODO.md`, and a `DEVLOG.md` entry "Haiku, build of plan 9bm".
- Build the test page with `PUBBY_TEST=1 npm run build`. Do **not** commit, push or publish: Opus does that after review.
- **Stop and report** if the code doesn't match this plan (for example, a function named here works differently) or a real choice is left open.

**Phone checklist (for Opus to give the user):**
1. Settings › Computer players shows Classic / Like people / Styles; pick Styles.
2. Single player with 4 computers: each has a style chip, not a level. Tap one to cycle the styles. All random resets them.
3. Give them one style each and play a few rounds:
   - The Tortoise takes clearly longer (about 7 s to lead) and the Speedster is quick.
   - The Schemer sometimes leads a joker early with a big hand.
   - The Folder gives up a lost last two.
4. Put two players on the same style: the game allows it.
5. Switch back to Classic or Like people: level chips are back and the computers play as before.
6. Online (if possible): the host picks Styles; the other phone sees the style names on the computer seats.


#### 9bm.G Opus review of the build (2026-12-12)

The hooks, the style layer, timing, Deal again, asks, forfeits and watching match 9bm. Two open points, decided:

1. **Watch roll: add a finaliser.** Plain FNV-1a of `` `${me}:${round}` `` is uneven on short strings (seat p3 at 30.4% for a 25% chance, p5 at 34.1%). After the FNV loop, apply the murmur3 finaliser before dividing by 2³²:
   - `h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b) >>> 0; h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35) >>> 0; h ^= h >>> 16; h >>>= 0;`

   Checked over seats p1 to p8 and rounds 1 to 2000: every seat is within ±3.1 points of 5% and 25%. The test in `tests/ai/playstyles.test.ts` stays as written.
2. **`STYLE_HABIT` stays at 0.35.** The Schemer's low leads are 52.6% in the arena (target 43%), and 0.6 did not help (51.5%). The cause is the plan's rule that the habit only changes the card **inside the engine's suit**: a "high" draw often finds no J+ in that suit, so the engine's low card stays. This is accepted for 4.1.0. The arena is a report, not a gate. Revisit when more recordings come in (re-tuning needs the user's OK, 12ak-Q5).

Line endings: leave them to git. The working-copy CRLF warnings are normalised on commit.
