### 9bo 11 Dec recording: findings for the play styles, and a "Recording is off" reminder (Opus 2026-12-12; `PROJECT.md` 12am; recording `testbed/recordings/2026-12-11.json`; part B is a PLAN for a Haiku helper, APPROVED by the user 2026-12-12 ("yes"), NOT BUILT; part A is data only, no style is changed until the user OKs it, `PROJECT.md` 12ak answer 5)

**The game:** 11 Dec, 4.0.0, Online, host's phone (full hands), 62 rounds (round 62 the Ultimate Round). Three people (Host = the Schemer, A = the Speedster, and a new tag that plays like B = the Folder; the Tortoise didn't play, user 2026-12-12) and two Hard Like people computers. The user forgot to switch recording on and turned it on during round 12: log entries 0 to 1984 have `at` 0 and there are no hands before log 1985. Hands from round 12 on replay with 0 mismatches over 51 round ends. Who's who: A and Host by tag; B by habits (closest friend profile; the Tortoise is ruled out, leads 3.2 s against 7.6 to 7.9 s; D less likely, 0 Deal again calls in 61 rounds against D's 4 in 14). Full write-up in the claude.ai Project doc `claude/pubby-recordings-analysis-2026-12-12.md` (tags matched to people stay out of the repo).

#### 9bo.A Findings per style (61 rounds before the Ultimate Round; for re-tuning, not applied)
| | Schemer (Host) | Speedster (A) | Folder (B?) |
|---|---|---|---|
| Lead / follow (median) | 3.0 s / 1.4 s (was 3.7 to 4.2 s) | 2.5 s / 1.1 s (same as before) | 3.2 s / 1.6 s (was 4.1 s) |
| High leads early / later | 74% / 24% (most late again) | 65% / 15% (was 43% early) | 68% / 16% (was 92% early) |
| Over when could duck | 11% | 11% | 12% |
| Slap card (average rank) | 8.2 | 7.8 | 8.8 (highest at the table again) |
| Deal again yes / calls | 41% / 19 (most calls) | 36% / 11 | 36% / 0 (none again; was 63% yes) |
| Take asks (own cards / target's) | 18 (8.5 / 3.5), most | 12 (13.1 / 2.8), bigger hands than before (7) | 6 (9.8 / 2.7) |
| Watch asks | 14 (was 26 to 27) | 12 (was 28) | 4 |
| Forfeits per round | 0.10 | 0.11 | 0.10 (was 0.32: folded much less) |
| Last two: in / lost | 28 / 9 (best) | 22 / 12 | 20 / 9 |
| Average place | 3.08 | 2.95 | 2.93 |

What may change in the styles if the user OKs it: Schemer and Folder think times shorter; Speedster more high leads early and asks with bigger hands; Folder fewer forfeits and fewer Deal again yes votes (the 0 calls already match). One game only; the cards dealt affect all of this.

**Hard Like people computers in this game (4.0.0):** follow 1.0 s (people 1.1 to 1.6 s, so 9bg's timing works). Weak in the last two: lost 32 of 54 (people 30 of 70); 28 of the 32 losses were forfeits; never picked up the waste pile (people 4 times). 215 of 245 watch requests came from them; people said No to 127 of 162 (already fixed in 9bn: computers never ask to watch). One computer refused 13 of 21 take asks (people refused 1 of 16). Not planned; ideas for later: fewer grudge refusals, a waste-pile pick-up now and then.

#### 9bo.B "Recording is off" line in the host's lobby (BUILT in 4.2.0, not pushed; plan approved 2026-12-12, written for a Haiku helper)
**Why:** the user forgot to switch recording on and lost rounds 1 to 11.
1. **Where:** the host's lobby only (Online, Nearby and pass-and-play setup), when the game has two or more people and `recordingSwitchOn()` is false. Never on guests' phones, never in single player.
2. **What:** one muted line under the player list: "Recording is off" with a small text button **Turn on**. Tapping it calls `setRecordingSwitch(true)` (`src/ui/recordstore.ts`) and the line changes to the existing "Recorded (anonymous)" chip. No pop-up, no timer, nothing that blocks Start.
3. **Not shown** once the switch is on, and not again mid-game (turning it on mid-game already works: the recorder starts at the next step).
4. **Tests:** a unit test of the show/hide rule (people count, host or guest, switch on or off); add the lobby line to `testbed/flash_check.py` only if it is drawn through `layer()` (it shouldn't be: it's part of the lobby screen).
5. **Phone checklist:** host an Online room with recording off and a second person: the line shows; tap Turn on: the chip shows and the Recordings screen shows the switch on; a guest's phone never shows the line; single player never shows it.
6. Version: the next number after 4.1.0 (Haiku picks it). Build on branch `play-styles`; nothing to main until the user says so.

#### 9bo.C Rename "The Folder" to "The Wildcard" (user 2026-12-12; BUILT in 4.2.0, not pushed; same version as 9bo.B)
**Why:** the name came from forfeiting a lot, and B forfeited much less in the 11 Dec game. The user picked "The Wildcard" (high-card slaps, big early leads, hard to read).
1. **Shown name only:** `src/ai/playstyles.ts` line `name: 'The Folder'` becomes `name: 'The Wildcard'`. The id stays `'folder'` (`PlayStyleId`, `PLAY_STYLE_IDS`, arena `--plays folder`, saved settings) so nothing else breaks. Doc comment above (`/** Folder (CODE.md 9bm.B.7). */`) becomes `/** Wildcard, id 'folder' (CODE.md 9bm.B.7, renamed 9bo.C). */`.
2. `testbed/style_check.py` `STYLE_LABELS`: `'The Folder'` becomes `'The Wildcard'`.
3. Comments in `src/ai/moves.ts` (the two 9bm.B.7 lines): "the Folder" becomes "the Wildcard (id folder)". No logic change.
4. Search `src`, `tests` and `testbed` for any other `Folder` text a player can see (quick rules, settings, tests that check the label) and change it the same way; stop and report if one is not a plain label.
5. No behaviour change: the style's settings stay as they are until the user OKs 9bo.A findings.
6. **Phone checklist:** the style picker and anywhere a style name shows (settings, lobby, quick rules) say "The Wildcard", never "The Folder"; a game with that style plays as before.
