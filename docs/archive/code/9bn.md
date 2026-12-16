### 9bn Known-slap guard and no computer watch requests (BUILT by Haiku 2026-12-12; committed on branch `play-styles` 2026-12-12, not on main; slap check 0 bad leads in 1,463; PLAN, Opus 2026-12-12; `PROJECT.md` 12al; built into the unpushed **4.1.0**, no new version; written for a Haiku helper; APPROVED by the user 2026-12-12 "it was in 4.0. also stop ai from asking to see cards. dont push anything to main yet")

**Why (Opus, 100 five-player games):** of 3,198 leads, 73 were last-two leads into the other player's known missing suit while holding a suit they still have, and 64 were attack leads into a known missing suit. Repeats happen because nothing remembers that a suit has already slapped me on my own lead. All computer types do it, Classic included. The guard below sits after every card rule (Normal rules, Hard's search, the 9bm style layer), so it catches every cause.

#### 9bn.A Memory (`src/ai/memory.ts`)
Add two fields. Both are cleared at round start and rebuilt by Carry on from the events, like the rest:
- `slappedLeads: Set<Suit>`: on `slapped` with `e.slapped === m.me` and `m.leader === m.me`, add `m.ledSuit` (if not null). This is read **before** the slap case clears the trick; `ledSuit` and `leader` are only reset at `trickResolved`.
- `lastSlapSuit: Suit | null`: on `slapped` with `e.slapped === m.me`, the suit of the slapper's card in `m.trick` (`t.player === e.slapper`, standard card). It stays null if that card was a joker.

#### 9bn.B The guard (`src/ai/moves.ts`, new function `slapGuard`, called in `chooseCardDetail`)
In `chooseCardDetail`, after `chosen` is set **and after the 9bm style layer**, when `persona.level !== 'easy'`, `v.ledSuit === null` and `chosen` is a standard card: `chosen = slapGuard(seen, m, chosen, legalSet)`.

`slapGuard`:
1. `card` = the chosen card. If `!knownSlap(m, seen, card.suit)` (eval.ts, 12r), return `chosen`.
2. `safe` = suits of my standard legal cards where `!knownSlap(m, seen, suit)`. If empty, return `chosen` (a real lock; the 9be lock breaker deals with it).
3. `holders` = players with `cardCount > 0`.
   - `lastTwo` = `holders.length === 2` and I am one of them, and the other has `cardCount >= 2`. The one-card case is left to the existing final-two lead rule.
   - `repeat` = `m.slappedLeads.has(card.suit)`.
   - If neither, return `chosen`: a first attack lead or a one-off style mistake is allowed.
4. Target suit: `m.lastSlapSuit` if it is in `safe`; otherwise the suit in `safe` with the lowest `leadRisk(m, seen, suit)` (ties: more cards held, then `SUITS` order).
5. Return my **lowest** legal card of the target suit.

Fair: it reads only `m` (public events) and my own hand.

#### 9bn.C No computer watch requests
- `decide.ts`: remove the `chooseWatch` call (and its import). `chooseWatch` stays exported but is no longer used by `decide`; add a comment "9bn.C: computers never ask to watch (user 2026-12-12)".
- `chooseWatchStop` and `choosePeekAnswer` are unchanged.
- The 9bm style field `watchChance` stays in the data and is unused. Add a comment saying so.
- `tests/ai/watchvote.test.ts`: the `chooseWatch` tests stay (they test the function). Add one test that `decide` never returns a `requestPeek` for a computer that is out, with the same positions (Like people and a style).

#### 9bn.D Tests (`tests/ai/slapguard.test.ts`, new)
1. **Last two:** hand-made position, me plus one other with 3 cards. The other is known void in hearts (a slap in `m.voids`), and I hold hearts and spades. For Classic Normal, Classic Hard, Like people Normal and Hard, and each of the four styles, over 30 seeds: the lead is never a heart.
2. **Repeat:** 4 players holding cards. `m.slappedLeads` has hearts, hearts is knownSlap (one player void), `m.lastSlapSuit` = diamonds, and I hold hearts, diamonds and spades, none of them knownSlap except hearts: the lead is my lowest diamond. Without diamonds held: the lowest card of the suit with the lowest `leadRisk`.
3. **Allowed first time:** the same position with `slappedLeads` empty and not in the last two: the guard returns the input unchanged (call `slapGuard` directly).
4. **Memory:** feed events (my lead, a slap by P on me with a spade) and check that `slappedLeads` and `lastSlapSuit` are set, and cleared at the next `roundStarted`.
5. `tests/ai/fairplay.test.ts` and `tests/ai/imports.test.ts` still pass.

#### 9bn.E Checks and report
- After each step, run only the relevant tests. At the end: `npm run check`, `npm test`, `python testbed/run_checks.py --since origin/main`.
- **Arena (the card choice changed, so one 600-game report, not a gate):** `npx tsx testbed/ai_arena.ts --games 600 --players 5 --levels normal,hard --rotate` with `--style classic`, then again with `--style people`. Report average place by level. Then `--plays schemer,speedster,folder,tortoise --rotate` (600 games), reporting average place and void-lead rate per style. Put the numbers in the DEVLOG.
- Rebuild the test page with `PUBBY_TEST=1 npm run build`.
- Docs: this section's status line, `PROJECT.md` 12al status, `TODO.md`, and a `DEVLOG.md` entry "Haiku, build of plan 9bn". **No commit, push or publish, and nothing to main** (user 2026-12-12).
- **Stop and report** if `chooseCardDetail`, `knownSlap` or the memory events don't work as described here.
