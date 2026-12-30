# Pubby recordings analysis, 28 Nov 2026

The file had 8 games; 7 had already been analysed (see the 24 and 26 Nov docs). The new one is **27 Nov, app 3.7.1, Online, 5 seats (P2 computer, P1 host), 23 rounds, 2 h 26 min**. It was recorded on the host's phone, so it has every hand ("full" view). Hands were replayed trick by trick from the snapshots, and every snapshot matched (jokers by count). Saved in the repo as `testbed/recordings/2026-11-28.json`. Log indexes below are positions in `games[0].log`.

## Overall
| Seat | Kind | Avg place | 1st | Last |
|---|---|---|---|---|
| P1 | person | 2.86 | 7 | 5 |
| P2 | computer | 2.82 | 3 | 3 |
| P3 | person | 2.82 | 5 | 2 |
| P4 | person | 3.14 | 4 | 4 |
| P5 | person | 3.36 | 3 | 8 |

Totals before the Ultimate Round: P2 26, P3 26, P1 25, P4 19, P5 14. P1 won the Ultimate Round.

- **Timing:** median computer lead 2.7 s (p90 5.1 s); people 4.6 s (p90 13.4 s). On 3.5.0 the computer took 4.9 s, so the 3.6.1 fix works.
- **Take-cards:** people asked 20 times (16 accepted); the computer never asked. It accepted all 4 asks made to it.
- **Deal again:** 22 calls (18 people, 4 computer), 17 passed.
- **Forfeits:** 10 by people, 3 by the computer.

## 1. Missing suit by elimination (user report confirmed)
The memory ignores `missingSuitDeclared`; it only learns a missing suit from a slap. Over 117 computer leads it led into a suit the table could work out by elimination (announced a missing suit, then shown the other three suits, none picked up since) **5 times**. It took the slap itself 4 times, 3 of them with a safe suit in hand:
- **log 168, round 2:** P5 had shown spades, diamonds and hearts. P2 led clubs 10 and picked up 4. It held all three other suits.
- **log 671, round 5:** spades into P5; P2 picked up. No safe suit, since hearts was a known slap too.
- **log 2650, round 17:** P4 had shown spades, clubs and hearts. P2 led diamonds 8 with a safe clubs 3 in hand, and picked up 3.
- **log 2942, round 19:** P3 had shown clubs, diamonds and hearts. P2 led spades 10, P3 slapped straight after, and P2 picked up. It held clubs and hearts.

People made elimination-only leads 3 times in 479 leads.

Also log 1396 (round 9): P2 led diamonds 10 into P5, who had slapped on diamonds the trick before, while holding clubs. Rule 12r should prevent this, and the code doesn't show why it happened. Plan 9bc.D investigates it.

## 2. Forfeiting the last two too early (user report confirmed)
- **log 256, round 2:** P2 held one card, the clubs 5, the last club left in the game. P3 (12 cards) had none, after playing under P2 three times (J under Q, 8 under 10, 6 under 9). Leading the 5 forces a slap, and a slapped last card wins. **P2 forfeited a won round.** Cause: `lockedLastTwo` treats "they're out of every suit I hold" as lost, and doesn't allow for the last card.
- **log 1432, round 9:** P2 forfeited with 11 cards against P1's 4. P1 was out of both of P2's suits, but each slap gives P2 the slapper's card, a suit P1 still holds, to lead back. Bad, but not proven lost.
- **log 2776, round 17:** at the pick-up choice, P2's spades 6 was higher than P1's spades 5, and the waste pile was large. A reasonable forfeit.

Final twos the computer played: rounds 1, 2, 4, 6, 9, 17 and 23. It won rounds 1, 4, 6 and 23.

## Plans
- `CODE.md` 9bc (3.7.2), for Haiku:
  - the computer works out a missing suit by elimination
  - mid-play forfeit only when an exact search over the known hands proves the round lost
  - tests built from the recorded positions
  - log 1396 investigated
  - computer level and style saved in recordings from now on
- `CODE.md` 9bd (3.8.0): random seats each game or each round, plus a "New seats" pop-up.
