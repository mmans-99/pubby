### 9bt The slap trap, smarter jokers, and The Crafty One (BUILT by Haiku 2026-12-13 as 4.5.0; tested by the user and pushed to main 2026-12-13; PLAN, Opus 2026-12-13; `PROJECT.md` 12ao; target **4.5.0**; written for a Haiku helper; APPROVED by the user 2026-12-13 ("start coding it"); Schemer `jokerEarly` 0 (Opus's recommendation, the user did not pick; easy to change))

**Evidence:** the 12 Dec recording (two games, 4.4.0), saved as `testbed/recordings/2026-12-12.json` (step G.1). The trap position: game 0 (23:14), log index 2288, seat P2 (Schemer), order P2 P4 P1 P3 P5, every suit a known slap (P4 hearts, P1 diamonds, P3 clubs, P5 spades); 4.4.0 leads `hearts-5` (P4 slaps at once) for 10 of 12 seeds. The real hands show the escape was `spades-5`: P5 (spades missing) plays last, and P1's only spade is the J♠, so P1 must go over and takes the slap. 9bt.A.4 picks spades (three players between me and P5; clubs is also in `m.slappedLeads`). Fair play: every rule below reads only `seen.view`, `Memory` and the seat's own hand, like the existing guard.

#### 9bt.A `slapGuard` (`src/ai/moves.ts`): rules 1 and 2
Change the signature to `slapGuard(seen, m, chosen, legalSet, deals: Weighted | null = null)` (`Weighted` from `read.ts`) and pass `ctx.deals` from `chooseCardDetail`. Still runs only for Normal and Hard, leads only (`v.ledSuit === null`), after the style layer, standard cards only.
1. Unchanged start: return `chosen` if it is not a standard card or its suit is not `knownSlap`.
2. `holders` = players with cards. If `holders.length === 2`: if the other player has 1 card, return `chosen` (unchanged exception); if `safe` (as now) is empty, return `chosen`.
3. **`safe` not empty: always redirect.** Delete the `if (!lastTwo && !repeat) return chosen;` line (and the now-unused `repeat`). The target and the card are chosen exactly as now (`lastSlapSuit` if safe, else lowest `leadRisk`, then more cards, then `SUITS` order; its lowest card).
4. **`safe` empty and 3 or more holders: pass the slap.** For each suit `s` I hold a legal standard card of: `low` = my lowest card of `s`; `z` = the first player clockwise after me (in `m.order`) who holds cards and has `pVoid(m, seen, z, s) === 1`; `between` = players after me and before `z` who hold cards. `score(s)` = `1 − Π over p in between of (1 − h(p))`, with `h(p) = deals ? pHigherW(deals, p, s, low.rank) : (p holds a known card of s above low.rank in m.known[p] ? 1 : 0.5)`; `score = 0` when `between` is empty. Sort the suits by: `Math.round(score × 10)` high first; then suits **not** in `m.slappedLeads` first; then more players in `between`; then more cards held of `s`; then `SUITS` order. Return the lowest card of the first suit.
5. Update the comment above `slapGuard` to describe 1 to 4 (cite 9bt.A, PROJECT 12ao).

#### 9bt.B Post-rules in `chooseCardDetail` (`src/ai/moves.ts`), after `slapGuard`, Normal and Hard only, in this order
Helper (private): `jokerLedThisTrick(seen, m) = v.ledSuit === null && m.leader !== null && m.leader !== seen.me && m.trick.length === 0`.
1. **Joker answering a joker (rule 4a).** If `chosen` is a joker, `jokerLedThisTrick`, 3 or more players hold cards, and I hold a legal standard card: `chance(s)` = `deals ? leadRiskW(m, seen, deals, s) : leadRisk(m, seen, s)` for each suit I hold. If **not** every chance is above `PEOPLE_TUNING.jokerEscapeRisk` (0.4), replace `chosen` with the lowest card of the suit with the lowest chance (ties: more cards, then `SUITS` order), then pass it through `slapGuard` again.
2. **No joker over a safe card (rule 4b).** If `chosen` is a joker, `v.ledSuit !== null`, and I hold legal cards of the led suit below the top card of the led suit in the trick: replace with my highest such card.
3. **Nothing at risk (rule 3).** Only when `chosen` is a standard card:
   - (a) `jokerLedThisTrick` and `yetToPlay(m, seen).length === 0`: replace with my highest-ranked legal standard card (ties: `SUITS` order).
   - (b) `v.ledSuit !== null`, `chosen` is of the led suit, `yetToPlay(m, seen).length === 0`, and every legal card I hold of the led suit is above the top card: replace with my highest card of the led suit.
4. Easy is untouched. Classic Normal and Hard get the rules too (every style).

#### 9bt.C Schemer jokers (`src/ai/playstyles.ts`)
`schemer.jokerEarly` 0.5 → **0**. Update the Schemer's `line` to 'Watches hands, saves high cards for late.' (it no longer plays jokers early).

#### 9bt.D The Crafty One (`src/ai/playstyles.ts` and everything that lists the styles)
1. `PlayStyleId` gains `'crafty'`; `PLAY_STYLE_IDS` and `SHOWN_PLAY_STYLES` gain it after `folder` (chip order: Random style → The Schemer → The Speedster → The Wildcard → The Crafty One → Hard). Random style picks from the four shown styles.
2. Entry (numbers from the 12 Dec recording, seat P4 in both games, 31 rounds; same formulas as 9bm.A: think lead = median − 600 ms; voidSlip, overTop, slapHigh = (recorded − Like people) / (1 − Like people) with Like people 0.06, 0.05, 0.81):
   `crafty: { id: 'crafty', name: 'The Crafty One', line: 'Slow and patient, leads low, throws big cards away on slaps.', base: 'hard', think: { lead: 4600, follow: 2000, slap: 2600 }, leadHigh: { early: 0.21, mid: 0.08, late: 0 }, leadLow: 0.62, voidSlip: 0.11, overTop: 0.04, slapHigh: 0.32, slapShort: 0, jokerEarly: 0, askMaxCards: 8, watchChance: 0.05, agreeWatch: 1.0, dealYesK: -0.60, dealCallC: 1.00, forfeitExtra: 0, habit: STYLE_HABIT }`
   (voidSlip has no effect on Normal and Hard after 9bt.A.3 when a safe suit is held; kept for the data.)
3. Lists that name every style: `tests/ai/playstyles.test.ts` (`YES_TARGET.crafty = 25`, `CALL_TARGET.crafty = 18`; the "random never tortoise" and `forfeitExtra` tests), `tests/ai/fairplay.test.ts:135`, `tests/ai/watchvote.test.ts:171-172`, `testbed/style_check.py:91`, `testbed/solo_check.py` (chip cycle), and any other list found with `grep -rn "'folder'" src tests testbed`. Nothing in the UI names a real person.

#### 9bt.E Tests (`tests/ai/slapguard.test.ts` and a new `tests/ai/slaptrap.test.ts`)
1. Existing slapguard tests that expect a first lead into a known void to be kept (`hearts-3` at lines ~65 and ~120): change them to expect the safe-suit card, unless the test is a last-two one-card case.
2. New: the trap position from the recording (`positionFromRecording`, game 0, index 2288, P2, `order` from the last `seatsShuffled` before it, persona `{ level: 'hard', personality: 'counter', style: 'people', play: 'schemer' }`): for seeds 0 to 11, `chooseCardDetail` never returns a heart and returns `spades-5`.
3. New, built positions (`tests/ai/position.ts`): 9bt.A.3 (first lead into a known void with a safe suit held is redirected); 9bt.A.4 (no safe suit, the void player straight after me in one suit and two seats later in another: the second suit's lowest card); 9bt.B.1 (joker led, a safe suit held: no joker; every suit risky: joker kept); 9bt.B.2 (K led, I hold 3 and 7 of the suit and a joker, engine says joker: the 7); 9bt.B.3a (last two, joker led, I hold 2♦ and 10♦: 10♦); 9bt.B.3b (last to play, all my cards of the suit above the top: the highest).
4. The fair-play test still passes.

#### 9bt.F Version and docs
`package.json` 4.5.0. Helper updates the 12ao status line, `TODO.md`, and a `DEVLOG.md` entry "Haiku, build of plan 9bt".

#### 9bt.G Checks (as `CLAUDE.md` "Checks")
1. The shared recording is in `testbed/recordings/2026-12-12.json` (copied by Opus 2026-12-13).
2. Helper: `npm run check`, `npm test`, the changed test files, `testbed/style_check.py`. Not the full set.
3. Opus after review: `testbed/run_checks.py --since origin/main`, one 600-game arena run (`--plays schemer,speedster,folder,crafty --rotate`, a report, not a gate) and `testbed/recorded_leads.ts testbed/recordings/2026-12-12.json` before and after (leads into a known void with a safe suit held should be 0 for Normal and Hard); `PUBBY_SLOW=1 npx tsx --test "tests/**/*.test.ts"` before the push (touches `src/ai/`).
