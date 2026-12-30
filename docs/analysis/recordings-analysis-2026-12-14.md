# Pubby recordings analysis, 14 Dec 2026

File: `87ae2f75-pubby-recordings-2026-12-14.txt`, games A to C, full logs with hands. Game D (14 Dec, the latest) was added from `b9c2bebf-pubby-recordings-2026-12-14-1.txt`, which also holds A to C; only D is added here. Me = tag `person1` (Person 1). All computers are Hard, Like people, with a play style. Stats are for regular rounds only; the Ultimate Round is shown separately.

**Style ids in recordings:** `folder` is Person 3 style (renamed in 4.2.0, `CODE.md` 9bo.C; the id was kept). `crafty` is Person 6 (4.5.0, `CODE.md` 9bt), copied from the new player (P4) in the two 12 Dec games.

Times the user gives are when a game ended; `recordedAt` is when it started.

| Game | Started (UTC) | Ended (user) | App | Regular rounds | Humans | Computers | Ultimate winner / loser |
|---|---|---|---|---|---|---|---|
| A | 12 Dec 22:14 | 12 Dec 23:12 | 4.4.0 | 11 | Person 1 (P1), Person 3 (P2 `person3`), Person 6 (P4 `person6`) | Person 3 style (P3), Person 2 style (P5) | Person 3 AI / Person 2 AI |
| B | 12 Dec 23:14 | 13 Dec 00:43 | 4.4.0 | 18 | Person 3 (P1 `person3`), Person 1 (P3), Person 6 (P4 `person6`) | Person 1 style (P2), Person 3 style (P5) | Person 3 / Person 6 |
| C | 13 Dec 22:01 | 14 Dec | 4.5.0 | 20 | Person 3 (P1 `person3`), Person 4 (P2 `person4`), Person 1 (P3), Person 2 (P5 `person2`) | Person 6 style (P4) | Person 2 / Person 3 |
| D | 14 Dec 22:37 | 14 Dec 23:37 | 4.5.0 | 11 | Person 1 (P1), Person 3 (P5 `person3`), Person 4 (P2 `person4`), Person 2 (P3 `person2`) | Person 2 style (P4) | Person 2 / Person 4 |

Who's who confirmed by the user on 14 Dec (games A and B), and on 13 Dec for game C (Person 4 by lead time; it fits). Game D's names follow the points-table order the user gave, which matches the seat totals; Person 4 tag `person4` is new and its slowest lead and follow times fit.

## Game D (14 Dec, 23:37): four humans and Person 2 AI

Started 22:37 UTC, ended 23:37 (user). App 4.5.0, online. Eleven regular rounds; the Ultimate Round (round 12) is left out of the table and the ranking. Points are the totals after round 11, which match the order the user gave (Person 3, Person 1, AI, Person 4, Person 2).

| Seat | Style | Points | Avg place | Round wins | Last | Forfeits | Times slapped | Cards picked up | Lead / follow (median) | High leads | Tap reaction | Reshuffle yes | Watch asks | Take asks made | Asks received acc / ref |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| P5 | Person 3 | 17 (1st) | 2.45 | 2 | 0 | 0 | 11 (fewest) | 35 (fewest) | 3.0 s / 1.4 s | 8% (of 24 leads) | 219 ms (1 tap) | 4 of 9 | 2 | 1 | 3 / 0 |
| P1 | Person 1 (you) | 13 (2nd) | 2.82 | 4 | 3 | 1 | 36 | 101 | 3.8 s / 1.6 s | 20% | none | 2 of 5 | 1 | 4 | 1 / 0 |
| P4 | Person 2 (AI) | 11 (3rd) | 3.00 | 3 | 2 | 2 | 23 | 67 | 2.4 s / 0.9 s | 24% | none | 0 of 10 | 0 | 1 | 2 / 1 |
| P2 | Person 4 | 10 (4th) | 3.09 | 2 | 3 | 0 | 32 | 90 | 6.8 s / 2.6 s | 15% | 0 ms (false start) | 5 of 8 | 0 | 1 | 3 / 0 |
| P3 | Person 2 | 4 (5th) | 3.64 | 0 | 3 | 1 | 42 (most) | 121 (most) | 2.9 s / 1.1 s | 21% | none | 1 of 8 | 9 | 5 | 2 / 0 |

- **Person 3:** top on points (17) and best average place (2.45), with no last places and no forfeits. Fewest slaps taken (11) and fewest cards picked up (35). Only 24 leads, so its lead and follow figures are thin.
- **Person 1 (you):** second on points (13) with the most round wins (4). One forfeit, in round 1.
- **AI (Person 2 style):** third on points (11). Two forfeits, in rounds 2 and 3, both ending in last place. It cast no in all 10 of its reshuffle votes. Its timing (2.4 s lead, 0.9 s follow) matches the other computers.
- **Person 4:** fourth on points (10). Slowest to lead (6.8 s) and to follow (2.6 s) in the game, three last places, 32 slaps taken. Its only tap was a false start.
- **Person 2 (human):** last on points (4) with no round wins, the most slaps taken (42) and cards picked up (121), and the most watch asks (9).
- **Ultimate Round (not in the ranking):** Person 2 won and Person 4 lost.

## Game C (13 Dec): four humans and Person 6 AI

| Seat | Style | Points | Avg place | Round wins | Last | Forfeits | Times slapped | Cards picked up | Lead / follow (median) | High leads | Tap reaction | Reshuffle yes | Watch asks | Take asks made | Asks received acc / ref |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| P1 | Person 3 | 26 (1st) | 2.70 | 3 | 0 | 0 | 37 (fewest) | 116 (fewest) | 3.7 s / 1.5 s | 19% | 226 ms | 7 of 20 | 1 | 3 | 5 / 0 |
| P3 | Person 1 (you) | 22 | 2.90 | 5 | 3 | 1 | 45 | 130 | 5.2 s / 1.4 s | 21% | 262 ms | 6 of 14 | 16 | 5 | 4 / 0 |
| P5 | Person 2 | 21 | 2.95 | 5 | 4 | 2 | 63 | 173 | 2.9 s / 1.2 s | 22% | 243 ms | 6 of 13 | 28 | 6 | 2 / 0 |
| P2 | Person 4 | 10 (last) | 3.50 | 4 | 8 | 0 | 72 (most) | 196 (most) | 8.4 s / 2.7 s | 13% | 123 ms | 8 of 18 | 0 | 6 | 2 / 0 |
| P4 | Person 6 (AI) | 21 | 2.95 | 3 | 5 | 3 | 38 | 118 | 2.6 s / 1.1 s | 30% | 389 ms | 1 of 15 | 0 | 1 | 5 / 3 |

- **Person 3:** best average place and points, no last places, no forfeits, fewest slaps taken; lost the Ultimate Round.
- **Person 2:** joint most round wins (5, with you), most watch asks; won the Ultimate Round.
- **Person 4:** slowest leader (8.4 s) and follower; most last places and slaps taken; no forfeits; fastest tap reaction.
- **Person 6 AI:** level with Person 2 on points. Its card-play timing (2.6 s lead) does not match the style's targets (4.6 s lead, 2.0 s follow in `playstyles.ts`), and its high-lead rate (30%) is above the style's early 21%. Three forfeits, all last places. Worth checking that the 4.5.0 style timing is applied online.

## Game B (12 to 13 Dec)
| Seat | Style | Points | Avg place | Round wins | Last | Forfeits | Times slapped | Lead / follow (median) |
|---|---|---|---|---|---|---|---|---|
| P4 | Person 6 | 32 | 2.22 | 7 | 2 | 1 | 32 | 5.6 s / 2.1 s |
| P3 | Person 1 (you) | 26 | 2.56 | 5 | 0 | 0 | 30 | 3.9 s / 1.6 s |
| P1 | Person 3 | 11 | 3.39 | 1 | 4 | 2 | 54 | 3.2 s / 1.6 s |
| P2 | Person 1 style (AI) | 11 | 3.39 | 4 | 7 | 6 (most) | 74 (most) | 2.6 s / 0.9 s |
| P5 | Person 3 style (AI) | 10 | 3.44 | 1 | 5 | 5 | 59 | 2.6 s / 0.9 s |

The two AIs had 11 of the 14 forfeits.

## Game A (12 Dec)
| Seat | Style | Points | Avg place | Round wins | Last | Forfeits | Times slapped | Lead / follow (median) |
|---|---|---|---|---|---|---|---|---|
| P3 | Person 3 style (AI) | 16 | 2.55 | 4 | 2 | 2 | 22 | 2.5 s / 0.9 s |
| P2 | Person 3 | 15 | 2.64 | 3 | 1 | 1 | 20 | 3.4 s / 1.6 s |
| P4 | Person 6 | 13 | 2.82 | 2 | 2 | 1 | 24 | 5.2 s / 2.1 s |
| P1 | Person 1 (you) | 9 | 3.18 | 2 | 3 | 2 | 30 | 4.6 s / 1.5 s |
| P5 | Person 2 style (AI) | 2 | 3.82 | 0 | 3 | 2 | 57 (most) | 2.5 s / 0.9 s |

## Rounds recorded per human (regular rounds, Ultimate Rounds left out)
| Human | 29 Nov | 1 Dec | 11 Dec | 12 Dec (A) | 12–13 Dec (B) | 13 Dec (C) | 14 Dec (D) | Total |
|---|---|---|---|---|---|---|---|---|
| Person 1 (user) | 14 | 19 | 61 | 11 | 18 | 20 | 11 | **154** |
| Person 3 | 14 (`person3`) | 19 (`person3`) | 61 (`person3`) | 11 | 18 | 20 | 11 (`person3`) | **154** |
| Person 2 | 14 (`person2`) | 19 (`person2`) | 61 (`person2`) | – | – | 20 | 11 (`person2`) | **125** |
| Person 4 | 14 (`person4`) | 19 (`person4`) | – | – | – | 20 | 11 (`person4`) | **64** |
| Person 6 | – | – | – | 11 (`person6`) | 18 (`person6`) | – | – | **29** |
| Person 5 | 14 (`person5`, 18 pts, top on points) | – | – | – | – | – | – | **14** |

- **Person 5** (user, 14 Dec): the fifth player on 29 Nov, a different person from everyone else (not Person 6). Called "Person 5" in the 29 Nov and 1 Dec docs. Only one game so far.
- The 11 Dec third player is Person 3 (user, 14 Dec: finished 3rd on points), which agrees with the 12 Dec doc's habit match to Person 3.
- Earlier games (24 to 28 Nov) have no tags and are not counted.

## Patterns across the three games
- **Forfeits are a computer weakness.** In regular rounds, computers forfeited 20 times (about 22% of their seat-rounds) and people 12 times (about 6%), counting game D. Every forfeit ended in last place.
- **Computer timing:** every styled computer led in about 2.5 s and followed in about 0.9 to 1.1 s, whatever its style. The styles' own think times (Person 4 slow, Person 6 4.6 s) don't show in these recordings. The game D Person 2 AI led in 2.4 s and followed in 0.9 s, in line with the rest.
- **Watch asks:** no computer watch requests were logged, while the 11 Dec game had 215. None were logged in game D either.
- **Person 4 pace holds.** Person 4 was the slowest to lead and to follow in both the 13 Dec and 14 Dec games.

## Caveats
- Small samples: 11 to 20 regular rounds per game.
- Lead and follow times are approximate (trick end to lead; previous card to next card).
- Game D counts joker leads (a `jokerPlayed` with `asLeader`) and the opening lead of each round as leads. Re-running game C that way moved its lead medians by up to about 0.5 s and its high-lead rates by up to about 1 point, so compare across games with care.
- High leads = share of leads that are Jack or higher (rank 11 to 14; jokers not counted). This is my reconstruction: it reproduces game C's earlier figures to within a point, not exactly.
- Tap reaction is the median of all taps, false starts counted as 0 ms. Game D had only two taps.
