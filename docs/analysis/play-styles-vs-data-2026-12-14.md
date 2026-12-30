# Play styles in code vs all the recordings (14 Dec 2026)

Compares the values in `src/ai/playstyles.ts` on main (4.5.0) with the same measures worked out from every tagged recording (29 Nov to 13 Dec; Schemer 143 rounds, Wildcard 143, Speedster 114, Tortoise 53, Crafty One 29). Measures use the code's own definitions (`PROJECT.md` 12ak, `CODE.md` 9bm.A):
- Phase by the player's hand size: early = 66% or more of the cards dealt, late = 4 or fewer, else mid. High = J or above, low = 6 or below.
- Think: lead = recorded median − 0.6 s; follow and slap = recorded medians.
- voidSlip = (share of all leads into a known missing suit while holding a safe suit − 0.06) / 0.94.
- overTop = (share going over the top when someone after is known void and a lower card was held − 0.05) / 0.95.
- slapHigh = (share slapping with the highest card − 0.81) / 0.19, floor 0.
- Deal again targets in `CODE.md` 9bm.E.1 and 9bt; all styles but the Tortoise now use dealYesK −0.60 ("worst 25% of hands", 9bp.F).
No change made: re-tuning needs the user's OK (12ak answer 5).

| Value | Schemer code / data | Speedster | Wildcard (`folder`) | Crafty One | Tortoise |
|---|---|---|---|---|---|
| Think lead (s) | 3.1 / 3.1 ✓ | 2.0 / 2.0 ✓ | **3.3 / 2.9** | 4.6 / 4.6 ✓ | **7.0 / 7.6** |
| Think follow (s) | 1.6 / 1.5 ✓ | 1.1 / 1.1 ✓ | 1.6 / 1.6 ✓ | 2.0 / 2.1 ✓ | 2.5 / 2.7 |
| Think slap (s) | 1.6 / 1.6 ✓ | 1.1 / 1.1 ✓ | 1.4 / 1.4 ✓ | 2.6 / 2.9 | 3.2 / 3.2 ✓ |
| leadHigh early | 0.34 / 0.33 ✓ | **0.31 / 0.25** | 0.25 / 0.28 | 0.21 / 0.21 ✓ | 0.16 / 0.18 ✓ |
| leadHigh mid | **0.15 / 0.22** | 0.15 / 0.17 ✓ | **0.19 / 0.09** | 0.08 / 0.09 ✓ | 0.14 / 0.14 ✓ |
| leadHigh late | **0.14 / 0.18** | 0.10 / 0.07 | 0.09 / 0.10 ✓ | 0 / 0 ✓ | 0.10 / 0.11 ✓ |
| leadLow | 0.43 / 0.46 ✓ | 0.52 / 0.53 ✓ | 0.57 / 0.55 ✓ | 0.62 / 0.63 ✓ | 0.62 / 0.60 ✓ |
| voidSlip | 0.07 / 0.07 ✓ | **0.06 / 0.11** | 0.03 / 0.05 | 0.11 / 0.11 ✓ | **0.17 / 0.07** |
| overTop (small samples: 23 / 22 / 34 / 5 / 9 chances) | **0.04 / 0.13** | **0.18 / 0.09** | 0 / 0.01 ✓ | 0.04 / 0.16 (5) | 0.01 / 0 ✓ |
| slapHigh | 0 / 0 ✓ | 0.21 / 0.26 ✓ | 0.26 / 0.19 | 0.32 / 0.32 ✓ | 0.89 / 0.91 ✓ |
| askMaxCards (data: 90th percentile of own hand at ask; median) | 12 / 14 (9) | **9 / 16 (9)** | 10 / 13 (9) | 8 / 10 (10) | 10 / 12 (5) |
| agreeWatch | **0.59 / 0.31** | **0.88 / 0.51** | **1.0 / 0.63** | 1.0 / no data | 0.94 / 0.88 ✓ |
| Deal again yes | **~25% (worst quarter) / 40%** | **~25% / 40%** | **~25% / 45%, votes ignore the hand** | **25% / 70%** (20 votes) | 69% / 49% |
| Deal again calls per round | 26% / 29% ✓ | 23% / 24% ✓ | **18% / 0.7%** (1 call in 143 rounds) | 18% / 21% ✓ | 18% / 15% ✓ |
| Forfeits per round (data) | 7.7% | 10.5% | 11.9% (code adds forfeitExtra 0.15) | 6.9% | 7.5% |
| Base level | hard | hard | hard | hard | normal |
| Real average place | 2.94 | 2.97 | 3.01 | **2.45** | 3.38 |

Also seen:
- Shown lines out of date: Wildcard "likes Deal again" (it almost never calls one, and votes yes about as often as others); Schemer "watches hands" (computers no longer ask to watch, 9bn).
- Online, every styled computer in the 12 and 13 Dec recordings led in about 2.5 s and followed in about 0.9 to 1.1 s whatever its style, so the think times above did not show (see `claude/pubby-recordings-analysis-2026-12-14.md`).
- In those games the styled computers forfeited about 23% of their rounds against about 6% for people.
- slapShort (Schemer 0.09) has no like-for-like figure: all five people slap from their shortest suit 60 to 78% of the time, the Schemer most (78%).
- Skill: the code wants Schemer best, then Speedster, Wildcard and Tortoise last. People: Crafty One best (small sample), Schemer, Speedster and Wildcard almost level (2.94 to 3.01), Tortoise clearly last.
