# Pubby: recordings 2026-11-26 (3 new games), rebuilt hands, and why computers wait

**Source:** 3 new online games, 5 seats each: two on 3.5.0 (11 and 7 rounds; 4 people + 1 computer, then 3 people + 2 computers) and one on 3.4.1 (6 rounds; 4 people + 1 computer). The file also held the 4 games from 2026-11-24 (3.3.1), used for before/after numbers. Every game is a "seat" recording (your phone was never host), so the hands were rebuilt from the public log (see section 2).

## 1. Why computers sometimes wait too long (fix planned: CODE.md 9ba, 3.6.1)

Time before a computer plays, measured on your phone:

| Situation | 3.3.1 median / p90 | 3.5.0 median / p90 | People (3.5.0) |
|---|---|---|---|
| Following in a trick | 0.9 s / 1.3 s | 0.6 s / 1.7 s | 1.4 s / 4.2 s |
| Leading after a clean trick | 2.4 s / 2.9 s | 2.0 s / 4.4 s | 2.9 s / 7.7 s |
| Leading after a slap or someone going out | 3.2 s / 5.7 s | **4.9 s / 9.1 s** | 3.6 s / 11.7 s |

Outliers: 72 s (3.5.0) and 95 s (3.3.1), both with no pause or vote in the log.

Causes (`src/ui/bots.ts`, `src/net/busy.ts`):
1. **The wait and the thinking add up.** A computer only moves when no phone has a pop-up open. A slap pop-up holds every phone for up to 3.5 s, the thinking timer already running is thrown away, and a full new think time (up to 4 s since 3.5.0) starts after the pop-up closes.
2. **Any new log entry restarts the thinking** (a watch ask, a ready tap).
3. **A phone that stays busy holds everyone, with no time limit.** The 72 s and 95 s waits may be this, or the host's phone leaving the screen.

3.6.0 doesn't touch timing. Plan 9ba (3.6.1): think during the pop-up; play 0.3 to 0.6 s after it closes, and at most 1.2 s later; quiet events don't restart the thinking; a phone busy over 8 s no longer holds the game.

## 2. How the hands were rebuilt

Every card's path is public: who played it, which slap sent a trick into which hand, every take (the whole hand moves) and the waste-pile pick-up. A card's dealt owner is whoever first played it. After a take, it is either of the two players. Suit voids narrow that down: a player who couldn't follow a suit held none of it. The cards never played belong to the loser, or to the last two after a forfeit. The deal's hand sizes settle the rest.

- **97% of cards tied to their dealt owner** (98 of 3,348 unresolved, nearly all cards that moved in a take). All 62 rounds match the dealt hand sizes.
- **Checked by replaying every round:** 63 impossible plays out of 4,944, all in rounds with unresolved cards. Decisions by a player with any unresolved card were left out.
- The 3.3.1 numbers match the 2026-11-24 analysis (people lead high 50%, low 33%, mid 18%, against 51/32/16 then).

## 3. Card play, from the rebuilt hands

| | People | Computers 3.3.1 | Computers 3.5.0 |
|---|---|---|---|
| Lead from the middle of a suit (holding 2+) | 14 to 18% | 5% | **11%** |
| Later leads with 3+ of the suit: middle | 27 to 30% | 8% | 18% |
| Lead the lowest | 33 to 37% | 48% | 51% |
| Tricks 1 to 3: lead the highest | 98 to 100% | 94% | 83% |
| Following under the top: highest card that stays under | 98 to 100% | 100% | 100% |
| Could go over or under: go over | 46 to 50% | 43% | 54% |
| Slap with the highest-ranked card in hand | 85 to 88% | 82% | 82% |
| Jokers led with 3+ cards (of all jokers played) | 55 to 72% | 36% | 33% |

- **Leads mix more since 3.4.0**, but still less than people. Computers lead the lowest card about half the time, which is easy to read.
- **Jokers:** people use a joker to lead safely while they still hold 3+ cards (72% of jokers in the new games). Computers mostly play theirs when following (56%).

## 4. Take-cards asks and the endgame

- **Asks:** computers ask with big hands (median 9 cards) at a target with 1 card (8 of 10 targets held 1 or 2). People ask with smaller hands (median 5), at targets with 2, and later (median trick 18 against 12.5).
- **What gets taken is junk:** average rank 4.9, and 65% of taken cards are 5 or lower. An ask is a cheap way to get the lead.
- **Forfeits:** people forfeited 14 times mid-play. In the new games 3 of 5 were locked (the opponent held none of their suits), holding a median of 7 cards against 2. Computers never forfeited mid-play: all 6 of their forfeits came at the pick-up-or-forfeit choice. 3.6.0's locked-forfeit rule matches what people do.

## 5. Which dealt hands do well (261 hands)

| Average card rank dealt | Average place (0 = 1st, 1 = last) | Came last |
|---|---|---|
| under 7 | 0.33 | 7% |
| 7 to 8 | 0.46 | 14% |
| 8 to 9 | 0.59 | 30% |
| 9 and up | 0.55 | 21% |

- **Low cards are good and high cards are bad.** High cards win tricks and soak up slaps. Being dealt a joker cuts the last-place rate from 22% to 14%. Missing suits and long suits help a little.
- **The computers' Deal again score (`handBadness`) already counts it this way.**
- **People vote to deal again mostly with higher-card hands** (average rank 8.5 voting yes, 7.6 voting no; only failed votes can be measured, since the first deal is replaced when a vote passes).

## 6. Dealt a missing suit (31 hands, all 7 games)

The rebuilt hands agree with every declaration: no one was dealt a missing suit without declaring it.

| | Missing a suit | Everyone else |
|---|---|---|
| Average place (0 = 1st, 1 = last) | **0.33** | 0.52 |
| Won the round | **42%** (people 50%, computers 31%) | 18% |
| Came last | 13% | 21% |
| Slaps given in the round | 3.4 | 2.5 |
| Cards picked up | 4.5 | 7.3 |

- **The biggest edge in the game.** In 5-player rounds a fair share of wins is 20%; a missing suit doubles it. People make more of it than computers.
- **Opening lead:** the declarer leads first, and 17 of 18 led their highest card of the suit (clears a high card while it is safe).
- **The secret lasts about 3 tricks.** Their first slap came at trick 3 (median; range 0 to 19). Before it showed, others led into the missing suit 26 times (people 17, computers 9).
- **Two players missing a suit at once:** 13 of the 31 hands were in rounds that needed a Reaction Tap.

**Leading into a suit someone is known to be missing** (shown by a slap and not picked up since), while holding a safe suit:
- People did it 115 times (13% of their leads). Computers did it 23 times (6%); rule 12r mostly stops them.
- It's an attack, not a mistake. People led their lowest card of the suit 46 times. In 38 of 112 such slaps (34%), the slap landed on someone else, a player who had played higher. When computers did it, they took the slap themselves 18 times out of 20.

## 7. Other things in the new games

- **3.5.0 refusals work.** The computer turned down the same person's ask twice in a row (round 10, trick 24); that person then took 7 cards from someone else. People accepted every ask.
- **Computer asks are spread out:** tricks 8 to 22 (on 3.3.1, 9 of 13 came on trick 9 exactly).
- **First waste-pile pick-up in any recording:** a person picked up 45 cards. Computers forfeited every pick-up-or-forfeit choice; 3.6.0 should change that.
- **Only computers refuse watch requests** (3 of 33 requests).
- **Lone computers still struggle:** with 4 people, the computer averaged 3.18 (3.5.0) and 3.67 (3.4.1, last of 5). People pile onto a computer: on 3.4.1, two people slapped it 18 times.
- **You:** best in the 7-round game (2.57 average place, 3 wins, never last).

## For Like people (9az)
Numbers to tune toward: middle leads at about 15% (about 27% later in a round with 3+ of the suit); lead with a joker while holding 3+ cards; ask later and with smaller hands; forfeit a locked last two; now and then, lead the lowest card into a known missing suit when a player still to play is likely to go higher (an attack, about 1 lead in 10). Hosting the recorded games still helps: it gives the exact hands, including the 3% the log can't place.
