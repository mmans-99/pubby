# Pubby recordings analysis, 29 Nov 2026

The file had 9 games. 8 were analysed before (see the 24, 26 and 28 Nov docs). The new one is **29 Nov, app 3.8.0, Online, 5 people, no computers, P1 host (the user), random seats every round, 15 rounds (round 15 the Ultimate Round), 1 h 42 min**. It was recorded on the host's phone, so it has every hand. It is the first game with player tags (3.7.2). It is not yet saved in `testbed/recordings/`, because this session had no push access.

## Random seats (9bd.F): working
- A `seatsShuffled` came before every round (15 of 15), and always before the winner picked the dealer.
- None of the 15 tables matched the one before it, rotations included. There were 13 different tables out of the 24 possible.
- Kept the same next player from one round to the next: 17 of 70 times. Chance alone gives about 17.5. The who-plays-after-whom counts are what chance gives (the highest was P2 → P1, 7 of 15; with 20 pairs, one pair that high is expected).
- Round 1 differed from the lobby order (lobby P1 P2 P5 P3 P4, drawn P1 P2 P3 P4 P5).
- All 1,212 card plays followed that round's drawn order (jokers excepted, since they are logged separately). There were no plays out of turn and no failures to follow suit.
- Hands replayed from the snapshots: 133 checks, 0 mismatches (jokers counted separately).
- Not shown by the file: whether every phone showed the same order. Only the host's phone records. The "New seats" pop-up is not logged.

## Other rules checked, all correct
- Ultimate Round: no Deal again vote and no swap.
- Deal again: 15 calls, 8 passed. Round 14 was dealt again twice; that is allowed (one vote per deal).
- Reaction Tap (round 8): P3 tapped in 223 ms and P2 in 234 ms. P2 led, which is right, because the slowest leads.
- Winner picks dealer: right every round. 4 times the winner picked themselves (all P5).
- 5 forfeits in the last two (rounds 1, 2, 3, 4 and 10). In rounds 1, 3 and 4 the forfeiting player could not have won. 3 waste-pile pick-ups (42, 49 and 36 cards); all 3 players who picked up still came last.

## Players (tags are anonymous profile ids)
| Seat | Tag | Avg place | 1st | Last | Points before UR | Slaps made | Slapped | Takes asked | Lead time (median) |
|---|---|---|---|---|---|---|---|---|---|
| P1 (host) | person1 | 3.13 | 3 | 2 | 14 | 36 | 43 | 3 | 3.8 s |
| P2 | person2 | 3.07 | 2 | 2 | 12 | 43 | 31 | 4 | 2.6 s |
| P3 | person3 | 2.67 | 4 | 2 | 17 | 40 | 34 | 2 | 3.8 s |
| P4 | person4 | 3.33 | 2 | 6 | 9 | 28 | 55 | 2 | 8.2 s |
| P5 | person5 | 2.80 | 4 | 3 | 18 | 44 | 28 | 6 | 5.8 s |

P5 led on points; P3 won the Ultimate Round and the game. P1 came last in the Ultimate Round.

- Take-cards: 17 asks, and every one was accepted.
- Watch: 52 requests, 12 refused. In round 1 the host asked P5 six times in 15 s while P5 was in the last two. P5 refused all six, because a refused request can be sent again straight away.
- Compared with 27 Nov (3.7.1): forfeits 5 in 15 rounds (was 10 in 23); Deal again passed 53% (was 77%).

## Play styles (this game only, 15 rounds; hands replayed from the log)
Measures used:
- **High lead:** a lead of J or higher. "Early" means the first 4 tricks of a round.
- **Over when could duck:** following suit with a card above the trick's highest card while holding a lower card of that suit.
- **Slap card:** the average rank of the off-suit card played when slapping.

| Seat | High leads early / later | Leads top of suit | Over when could duck | Slap card | Deal again yes | Takes: own cards / target's cards |
|---|---|---|---|---|---|---|
| P1 | 77% / 18% | 73% | 35% | 8.9 | 33% | 11.3 / 1.3 (3 asks) |
| P2 | 40% / 21% | 57% | 32% | 8.4 | 50% | 7.8 / 1.8 (4) |
| P3 | 70% / 6% | 75% | 16% | 9.3 | 57% | 6.5 / 2.0 (2) |
| P4 | 60% / 11% | 53% | 27% | 7.5 | 38% | 4.5 / 2.5 (2) |
| P5 | 81% / 4% | 67% | 40% | 8.9 | 27% | 6.3 / 4.7 (6) |

Jokers still in hand when the player went out (wasted): P2 3, P4 4, P1 1, P3 0, P5 0.

- **P1 (host):** aggressive and keeps leading high late in a round (18%). Asks for cards with a big hand from players nearly out. Votes against Deal again.
- **P2:** fastest player. Leads low early and saves high cards for later. Calls Deal again most (5) and keeps jokers too long.
- **P3:** high early, then low late; ducks under when it can (16% over); slaps with the highest cards. The tidiest style, and the best average place.
- **P4:** slowest player. Often leads the lowest card of a suit and slaps with low cards, so high cards stay in hand. Slapped the most (55), came last 6 times, and wasted 4 jokers.
- **P5:** the most high leads early (81%), almost none late (4%); most likely to go over (40%). Asks for cards most (6), from bigger hands. Least keen on Deal again, and never wasted a joker.

One game only; the cards dealt affect all of this. Earlier recordings have no tags and the seats were shuffled, so players can't be matched across games until more tagged games arrive.

## Possible follow-ups (not planned)
- A short wait after a refused watch request.
- Compare play styles by tag once more tagged games exist.
- Add this game to `testbed/recordings/`.
