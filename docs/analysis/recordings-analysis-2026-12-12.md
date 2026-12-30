# Pubby recordings analysis, 12 Dec 2026

One game in the file: **11 Dec, app 4.0.0, Online, 3 people plus 2 computers (P1 and P2, both Hard, Like people), host P4 (the user, tag b2d814), 62 rounds (round 62 the Ultimate Round).** Recorded on the host's phone, full hands.

## Recording gap (explained)
- Log entries 0 to 1984 (rounds 1 to 11 and most of 12) have no times (`at` 0), and the first hand snapshot is at log 1985 (round 12). The user forgot to switch recording on and turned it on during round 12 (user, 12 Dec 03:13), so this is not a bug. The earlier log is the saved game's log with no times. From round 12 to the end took 3 h 19 min.
- Hands replayed from round 12: 51 round-end checks, 0 mismatches. No plays out of turn.

## Who's who
The user's nicknames (12 Dec): **Speedster** = Friend A, **Tortoise** = Friend C (the slow one), **Folder**, **Schemer**. The Tortoise didn't play (confirmed by the user); only three people played.

| Seat | Tag | Who | How we know |
|---|---|---|---|
| P3 | bf67e2 | Speedster (Friend A) | same tag as 1 Dec; style match closest to own 1 Dec game (2.0) |
| P4 | b2d814 | Host (the user), Schemer if that's the user | same tag; style match closest to own 1 Dec game (2.28) |
| P5 | eb266d (new tag) | most likely Friend B (Folder) | closest friend profile is Friend B on 29 Nov (3.44); not the Tortoise (leads in 3.2 s, the Tortoise takes 7.6 to 7.9 s); Friend D less likely (D called Deal again 4 times in 14 rounds; P5 called 0 in 61, like B's 0 and 1) |

Style match: 10 steady habits (lead and follow time, high leads early and later, over when could duck, slap card, Deal again yes rate, Deal again calls, take asks and forfeits per round), z-scored. Watch requests and hand size when asking were dropped, because they depend on the table (computers asked to watch a lot here).

## Results (before the Ultimate Round, 61 rounds)
| Seat | Kind | Avg place | 1st | Last | Lead / follow (median) | Slapped | Last two: in / lost / forfeits / pick-ups |
|---|---|---|---|---|---|---|---|
| P1 | computer | 3.11 | 17 | 18 | 2.3 s / 1.0 s | 207 | 29 / 18 / 15 / 0 |
| P2 | computer | 2.92 | 14 | 14 | 2.4 s / 1.0 s | 177 | 25 / 14 / 13 / 0 |
| P3 | Speedster | 2.95 | 9 | 11 | 2.5 s / 1.1 s | 162 | 22 / 12 / 7 / 1 |
| P4 | host | 3.08 | 11 | 9 | 3.0 s / 1.4 s | 170 | 28 / 9 / 6 / 2 |
| P5 | Folder? | 2.93 | 10 | 9 | 3.2 s / 1.6 s | 131 | 20 / 9 / 6 / 1 |

Totals before the Ultimate Round: P2 66, P5 65, P3 64, P4 56, P1 54. P3 called the Ultimate Round (round 61); everyone voted yes except the host. The host won it and the game; P3 came last.

## Styles
| Seat | High leads early / later | Over when could duck | Slap card | Deal again yes / calls | Take asks (own cards / target's) | Watch asks |
|---|---|---|---|---|---|---|
| P3 Speedster | 65% / 15% | 11% | 7.8 | 36% / 11 | 12 (13.1 / 2.8) | 12 |
| P4 host | 74% / 24% | 11% | 8.2 | 41% / 19 | 18 (8.5 / 3.5) | 14 |
| P5 | 68% / 16% | 12% | 8.8 | 36% / 0 | 6 (9.8 / 2.7) | 4 |
| P1 computer | 47% / 16% | 14% | 8.1 | 24% / 14 | 5 (6.7 / 3.0) | 102 |
| P2 computer | 45% / 12% | 16% | 8.1 | 36% / 12 | 8 (4.0 / 2.1) | 113 |

## Computers (Hard, Like people)
- **Timing:** now inside the people's range (follow 1.0 s vs 1.1 to 1.6 s). 9bg's slower follow worked.
- **Middle of the table on results:** P2 2.92 (best by a hair), P1 3.11 (worst).
- **Last two is their weak spot:** lost 32 of 54 (59%) against people's 30 of 70 (43%; host 9 of 28). Almost every loss was a forfeit (28 of 32). They never picked up the waste pile; people did 4 times.
- **Watch asks:** 215 of the 245 requests came from computers, 2 to 4 per round, going round the players after each No. People said No to 127 of 162 (78%).
- **Take-cards refusals:** P2 refused 13 of 21 asks (P3 was refused 6 times, the host 5). P1 refused 4 of 12. People refused 1 of 16.
- Long slap runs happen to everyone (up to 11 to 12 slaps in one round, people included).

## Possible follow-ups (not planned)
- Fewer computer watch asks (one per round, or stop after a No).
- Fewer grudge refusals of take asks.
- Check computer forfeits in the last two, and let them sometimes pick up the waste pile.
- Maybe a reminder to switch recording on when an online game with two or more people starts.
- Add this game to `testbed/recordings/`.
