# Pubby recordings analysis, 2 Dec 2026

The file had 10 games, and one is new: **1 Dec, app 3.8.0, Online, 4 people plus one computer (P3, Hard, Like people), host P5 (the user), random seats each game, 20 rounds (round 20 the Ultimate Round), 1 h 59 min.** It was recorded on the host's phone, so it has every hand. Hands were replayed from the log: 153 snapshot checks, 0 mismatches. There were no plays out of turn and no failures to follow suit. The recording is not yet in `testbed/recordings/`.

## Random seats each game (9bd.F item 2): working
- There was one draw at the start and the same seats for all 20 rounds. Every play followed that order.
- Note: the recorder numbers seats P1 to P5 in table order after the draw, so the drawn order always reads P1 P2 P3 P4 P5. The lobby order is in `gameStarted.players` (here P5 P1 P4 P3 P2).

## Player tags: three friends got new tags
- Only the host's tag (person1) is the same as on 29 Nov. The three other people all have tags that were not seen before.
- The code keeps one tag per profile on a phone (`src/ui/tags.ts`; it is kept across updates and backups). So a new tag means a different phone, browser or profile name, or that the app's data was cleared. The user doesn't know how they joined (2 Dec).

## Who's who (confirmed by the user, 2 Dec)
| Person | 29 Nov seat and tag | 1 Dec seat and tag |
|---|---|---|
| Host (the user) | P1 person1 | P5 person1 |
| Person 2 | P2 person2 | P1 person2 |
| Person 3 | P3 person3 | P2 person3 |
| Person 4 | P4 person4 | P4 person4 |
| Person 5 | P5 person5 | not playing |

The style match below guessed all four correctly before the user confirmed them.

## Results
| Seat | Kind | Avg place | 1st | Last | Points before UR | Slapped | Forfeits | Lead time (median) |
|---|---|---|---|---|---|---|---|---|
| P1 (Person 2) | person person2 | 3.00 | 4 | 4 | 20 | 44 | 2 | 2.6 s |
| P2 (Person 3) | person person3 | 3.55 | 2 | 7 | 8 | 66 | 6 | 4.2 s |
| P3 | computer (Hard, Like people) | 2.60 | 6 | 1 | 29 | 44 | 1 | 2.6 s |
| P4 (Person 4) | person person4 | 3.15 | 3 | 5 | 14 | 49 | 3 | 8.0 s |
| P5 (host) | person person1 | 2.70 | 5 | 3 | 24 | 55 | 2 | 4.9 s |

P1 called the Ultimate Round in round 19 while the computer led on points. The computer voted yes. In the Ultimate Round, P4 won and the computer came last, so P4 won the game.

## Play styles, 1 Dec
| Seat | High leads early / later | Slap card | Deal again yes / calls | Takes asked (own cards) | Watch requests |
|---|---|---|---|---|---|
| P1 Person 2 | 43% / 15% | 7.6 | 43% / 6 | 2 (7) | 28 |
| P2 Person 3 | 92% / 14% | 9.7 | 65% / 0 | 3 (11) | 1 |
| P3 computer | 75% / 15% | 8.7 | 27% / 5 | 1 (6) | 0 |
| P4 Person 4 | 58% / 8% | 7.9 | 56% / 4 | 7 (6.6) | 1 |
| P5 host | 64% / 22% | 8.2 | 27% / 5 | 5 (10) | 26 |

## Style match against 29 Nov
Each person was scored on 12 style measures: lead and follow time, high leads early and later, low leads, going over when a duck was possible, slap card, Deal again votes and calls, take asks and hand size when asking, and watch requests. The distance between games is z-scored; lower means more alike.

| 1 Dec | Closest on 29 Nov | Distance | Next closest | Confirmed |
|---|---|---|---|---|
| P1 person2 | P2 person2 | 2.43 | 4.42 | yes |
| P2 person3 | P3 person3 | 3.58 | 4.83 | yes |
| P4 person4 | P4 person4 | 3.23 | 4.20 | yes |
| P5 person1 | P1 person1 | 2.33 | 3.96 | yes (same tag) |

This works with 12 measures over 15 to 20 rounds. When tags change, it is a usable way to tell players apart.

### Habits that held across both games
- **Person 2:** the fastest player (about 2.6 s to lead), leads low early, and makes many watch requests.
- **Person 3:** leads high early and slaps with the highest cards, and likes Deal again. Won on 29 Nov but came last 7 times on 1 Dec.
- **Person 4:** the slowest player (about 8 s to lead), with few high leads late in a round. Came last most often in both games (6 and 5).
- **Host:** leads high cards late in a round, asks for cards while holding a big hand, and votes against Deal again.

## Computer (Hard, Like people)
- It was the best player at the table: the best average place, the most round wins, only one last place, and the most points.
- **Timing:** its median lead was 2.6 s, the same as the fastest person. Its median follow was 0.7 s, faster than every person (1.1 to 2.6 s).
- **Take-cards:** it asked once in 20 rounds; people asked 2 to 7 times. It accepted both asks made to it.
- **Leads into a known missing suit:** 11 times, and it took the slap every time. The full hands show that it had no safe lead each time, and the current code picks the same cards on the rebuilt positions.
- **Forfeit:** one, in the Ultimate Round (log 3244), which was proven lost.

### Round 6 lock (logs 1039 to 1083), checked against the full hands
- Players still in: P3 (computer), P5 and P2, in that order, with nobody between P3 and P5. P5 had no hearts; P2 had no clubs or diamonds; every other diamond had been played.
- From log 1043, every card in P3's hand was certain to be slapped. A joker or an attack lead could not help: it held no joker, and nobody played between it and P5.
- It did use the safe cards it got back from slaps: spades-10 at log 1059 and spades-6 at log 1067 both went round without a slap.
- Leading the slapped-in clubs instead would have been no better: P5 follows low and P2 slaps, so P3 still picks up.
- **The way out it missed: take-cards.** At log 1043 it could have taken P5's 10 cards (clubs, spades and two jokers). That ends the lock, because P5, the player slapping it, goes out; P5 came 3rd anyway. P3 would then have had every suit and two jokers for the last two against P2.
- Why it didn't ask: Like people only asks with 6 cards or fewer (`askMaxCards`, `src/ai/people.ts`), plus a chance roll. It had 7 cards, and every slap made the hand bigger, so the lock itself kept it from asking.

## People
- Forfeits: 14 in 20 rounds (13 by people). P2 forfeited 6 times and came last 7 times.
- Only one waste-pile pick-up (P4, 34 cards, round 12), and P4 still came last.
- Deal again: 20 calls, 12 passed. Take-cards: 18 asks, all accepted.
- Reaction Tap, round 5: P1 false-started and so led, which is right.
- Watch: 56 requests.

## The host across two games (tag person1; 29 Nov was P1, 1 Dec was P5)
| | 29 Nov | 1 Dec |
|---|---|---|
| High leads early / later | 77% / 18% | 64% / 22% |
| Over when could duck | 35% | 38% |
| Deal again yes | 33% | 27% |
| Takes: own cards / target's cards | 11.3 / 1.3 | 10 / 3.4 |
| Avg place | 3.13 | 2.70 |

## Possible follow-ups (not planned)
- Lock breaker for computers (proposed 2 Dec, awaiting approval).
- The computer's follow time (0.7 s) is quicker than any person's. A small extra delay would make it feel more human.
- Add this game to `testbed/recordings/`.
