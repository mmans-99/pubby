## 9bk. Street Fighter round-end Easter egg: Perfect and You Lose (PLAN, Opus, user 2026-12-04 20:33; spec `PROJECT.md` 12b; written for Haiku; target **3.12.0**; APPROVED by the user 2026-12-04 20:38, including Perfect then You Lose for a 2-player win; A to G BUILT 2026-12-04 by Haiku; 9bk.H (full roster) BUILT 2026-12-04 20:59 by Haiku; not yet pushed)

Extends 9bj.E. Same name list (`EGG_NAMES`), same secrecy (no setting, no text in the UI or quick rules). The files are already in `src/audio/samples/`, made from the user's uploads and normalised to about -1 dB peak: `sf-perfect.mp3` (0.73 s) and `sf-you-lose.mp3` (1.54 s; "You", a 0.08 s gap, then "Lose", joined into one file). Do not re-encode them.

Rules (user 20:33, both answered "every phone"):
- **Perfect:** when a player with a Street Fighter name comes **1st** in a round, **every phone** plays Perfect instead of its usual sound for that (the fanfare, or at the round end each phone's own fanfare, bells or trombone).
- **You Lose:** when the round ends with a Street Fighter-named player **second to last** (they got away in the final two, whichever way the round ended: played out, the other forfeited, final-two pick-up), **every phone** plays You Lose instead of its own round-end sound (trombone, bells or fanfare).
- **Both at once** (only possible when the player who comes 1st goes out in the round-ending batch, for example a 2-player round won by Ryu): Perfect, then You Lose, one after the other (both are big effects, so the queue already plays them in turn).
- Everything else at the round end is unchanged: Ultimate winner, coward, vote result, HAHAHA and so on still play after.
- Only the player's name decides; the other player's name doesn't matter. Computer players count too.

### 9bk.A Files and engine
1. `SampleName` (engine.ts) gains `'sf-perfect' | 'sf-you-lose'`; `samplefiles.ts` imports both files. Nothing else in the engine changes.

### 9bk.B `src/audio/egg.ts`
1. `export function isEggName(name: string): boolean` (the `EGG_NAMES` test). `eggClip` uses it. No seed: these clips are not random.

### 9bk.C `src/audio/sfx.ts`, `eventSounds`
1. Uses the existing `egg?: EggContext` parameter (9bj.E.6). With no `egg`, behaviour is exactly as today (existing tests unchanged).
2. Work out first:
   - `perfect`: a `playerOut` event with `place === 1` in this batch whose player `isEggName(egg.nameOf(player))`.
   - `youLose`: a `roundEnded` event whose `finishingOrder` has at least 2 players and whose second-to-last player has a Street Fighter name.
3. Round-end batch (`end` and `me` known), when `perfect || youLose`: instead of this phone's own sound, play `sfx('roundWinner', 0, { clip: 'sf-perfect' })` if `perfect`, then `sfx('lastPlace', 0, { clip: 'sf-you-lose' })` if `youLose`. Otherwise the 9aq.19 B rule as today.
4. Round-end batch with no `me` (the old everyone path) and the not-round-end path: each `playerOut` with place 1 plays `roundWinner` with `{ clip: 'sf-perfect' }` when `perfect`; at the end, `lastPlace` plays with `{ clip: 'sf-you-lose' }` when `youLose`. Other places unchanged.
5. The sound queue still logs the effect name (`roundWinner`, `lastPlace`), not the clip.

### 9bk.D `src/ui/game.ts`
1. The trick-animation path calls `eventSounds(a.after, false, ...)` with no `egg` today, so a round that ends on a trick would miss the egg. Pass the same egg context as the other call: `{ nameOf: (id) => nameOf(session, id), round }`. Keep the session it needs on `TrickAnim` (for example store the `EggContext` made in `absorb`), so it uses the names from when the trick ended.

### 9bk.E Tests (`tests/audio/eventsounds.test.ts`, `tests/audio/egg.test.ts`)
1. `isEggName`: the 9bj.F matches and non-matches.
2. Ryu goes out 1st mid-round (not a round-end batch): logs `roundWinner` once (the Perfect clip; check the clip through a small test hook, for example exporting the last clip played for checks, or by asserting on a new `sfxClipLog` kept beside `sfxLog`).
3. 4 players, round end, finishing order ann, ben, ryu, dan: every phone (ann, ben, ryu, dan) logs only `lastPlace` with the You Lose clip.
4. 2 players, round end, ryu, sam: both phones log `roundWinner` (Perfect) then `lastPlace` (You Lose).
5. Ryu comes last (sam, ryu): no egg; each phone as today (trombone on Ryu's phone).
6. No `egg` passed: every existing test unchanged.

### 9bk.F Version, docs, test build
1. Version **3.12.0**. Update `TODO.md`, `DEVLOG.md`; `PROJECT.md` 12b already updated by this plan.
2. Checks as in CLAUDE.md (no arena). `testbed/sound_check.py` must still pass.
3. Test build, phone checklist:
   1. Name yourself **Ryu** and win a round (go out 1st): Perfect plays instead of the fanfare.
   2. As Ryu, end up in the final two and get away: You Lose plays instead of your round-end sound.
   3. 2-player game as Ryu, win the round: Perfect, then You Lose.
   4. As Ryu, come last: the trombone as usual.
   5. Name yourself something else: no Street Fighter sounds at the round end.
   6. Slap clips (9bj) still work as before.
   7. Online or Nearby (live app, after push): every phone hears Perfect / You Lose for the Street Fighter-named player.

### 9bk.H Full Street Fighter roster (user 2026-12-04 20:49 to 20:50; part of 3.12.0; approved through the user's answers)
User: "Ryu" was only an example, any Street Fighter name counts; use the whole roster, old games included. Answers (20:50): **leave out names that are ordinary first names** (so real friends don't set it off), and **no guest fighters** (Terry Bogard, Mai Shiranui, Tifa).

Replace `EGG_NAMES` in `src/audio/egg.ts` with this list (whole words, any case; used by the slap clips, Perfect and You Lose alike):

| Game | Names that count |
|---|---|
| Street Fighter (1987) | Ryu, Ken, Sagat, Adon, Birdie, Geki, Retsu |
| Street Fighter II | Guile, Chun-Li (also "Chun Li", "ChunLi"), Blanka, Zangief, Dhalsim, E. Honda (also "Honda"), Balrog, Vega, M. Bison (also "Bison"), Cammy, Fei Long, Dee Jay, T. Hawk, Akuma (Japanese name Gouki) |
| Street Fighter Alpha | Nash (Charlie Nash), Sodom, Rolento, Sakura, R. Mika (also "Rainbow Mika"), Juni |
| Street Fighter III | Necro, Oro, Urien, Makoto, Ibuki |
| Street Fighter IV | C. Viper (also "Crimson Viper"), El Fuerte, Gouken, Hakan, Juri, Decapre |
| Street Fighter V | Rashid, Necalli, F.A.N.G (also "FANG"), Kolin, Menat, Zeku, Falke, Kage |
| Street Fighter 6 | A.K.I. (with the dots; plain "Aki" doesn't count) |
| Any | "Street Fighter", "StreetFighter" |

Ken and Sakura stay although they are first names (the user kept "Ken" on 2026-12-04 20:01; Sakura was in 3.11.0).

**Left out, ordinary first names (user 20:50):** Dan, Gen, Joe, Lee, Mike, Eagle (SF1); Charlie, Rose, Guy, Cody, Karin, Juli (Alpha); Alex, Sean, Dudley, Elena, Hugo, Yun, Yang, Remy, Gill (III); Abel, Seth, Rufus (IV); Laura, Ed, Abigail, Lucia, Luke (V); Jamie, Kimberly, Lily, Manon, Marisa, JP (6). **Left out, ordinary words or single letters:** Q, G, Twelve, Oni, Poison. **Left out, guests:** Terry Bogard, Mai Shiranui, Tifa. Unannounced or unconfirmed future DLC is not added.

Regex (write it exactly; `\b` on both ends):
```ts
const EGG_NAMES = /\b(street ?fighter|ryu|ken|sagat|adon|birdie|geki|retsu|guile|chun[- ]?li|blanka|zangief|dhalsim|e\.? ?honda|honda|balrog|vega|m\.? ?bison|bison|cammy|fei ?long|dee ?jay|t\.? ?hawk|akuma|gouki|nash|sodom|rolento|sakura|r\.? ?mika|rainbow ?mika|juni|necro|oro|urien|makoto|ibuki|c\.? ?viper|crimson ?viper|el ?fuerte|gouken|hakan|juri|decapre|rashid|necalli|f\.?a\.?n\.?g|kolin|menat|zeku|falke|kage|a\.k\.i\.?)\b/i;
```
Note: `a\.k\.i\.?` needs the dots, so "Aki" alone doesn't count. "Mika" alone doesn't count (needs "R." or "Rainbow").

Tests (`tests/audio/egg.test.ts`):
1. Match: Ryu, Ken, Adon, Geki, Retsu, Zangief, Dee Jay, T. Hawk, Fei Long, Gouki, Nash, R. Mika, Rainbow Mika, Juni, Oro, Makoto, Crimson Viper, C. Viper, El Fuerte, Decapre, Rashid, F.A.N.G, FANG, Kolin, Falke, Kage, A.K.I., Street Fighter.
2. No match: Dan, Joe, Mike, Lee, Alex, Ed, Luke, Lily, Laura, Jamie, Rose, Guy, Karin, Hugo, Mika, Aki, Q, Terry Bogard, Tifa, Mai, Kenny, Ryan, Vegan, Hondas, Kenneth, Nashville.
3. The 9bj/9bk tests keep passing.

Phone checklist (add to 9bk.F.3): 8. Name yourself **Zangief** (or any older name like Adon or Fei Long): the slap clips, Perfect and You Lose work. 9. Name yourself **Dan** or **Mike**: no Street Fighter sounds.

### 9bk.G Licence
- Same as 9bj.H: these are Capcom's clips (uploaded by the user). Capcom's permission, or removal, before any public release.
