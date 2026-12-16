## 9bj. Agreed sounds: recorded card sounds, felt tap, new slap, Street Fighter Easter egg (BUILT 2026-12-04 by Haiku, 3.11.0, on the user's "build 9bj"; plan by Opus, user 2026-12-04 19:30 to 20:01; spec `PROJECT.md` 12b; pushed 2026-12-04, phone test still to do)

Chosen on the sound board https://claude.ai/artifact/Q1Bf71Xg86U84g2Y5W8KcZ (the user listened to every sound there). The sample files are already in the repo, normalised (peak about -1 dB): `src/audio/samples/`. Do not re-encode them. Every effect not named below stays exactly as it is.

| Effect (`Sfx`) | New sound | File / code |
|---|---|---|
| `tap` | Felt tap: one soft card landing on the felt (synth) | code in 9bj.C |
| `play` | Recorded card put down | `card-down.mp3` (0.34 s) |
| `deal` | Recorded card slid off the deck | `card-pull-up.mp3` (0.37 s) |
| `trickDone` | Recorded card slide | `card-pull-down.mp3` (0.34 s) |
| `pickUp` | Recorded cards picked up | `card-pickup.mp3` (0.55 s) |
| `shuffle` | Recorded deck shuffle, **played once** (was twice) | `shuffle.mp3` (0.67 s) |
| `slap` | Recorded hard slap (replaces the Huge synth slap; the SLAP! pop-up is unchanged) | `slap.mp3` (0.65 s) |
| `slap`, Easter egg | A random Street Fighter clip when **the slapper** has a Street Fighter name (9bj.E) | `sf-hadouken.mp3`, `sf-shoryuken.mp3`, `sf-yoga-fire.mp3`, `sf-tiger.mp3`, `sf-sonic-boom.mp3` (0.78 to 1.49 s) |

Unchanged: music (all four tracks), joker, gotAway, lastPlace, roundWinner, ultimateWinner, coward, voteResult, tapReady, tapGo, reaction, badboy, yourTurn, notAllowed, knock, paused, resumed, laugh. The alternatives on the board (Smack, Wood knocks, Chirp and so on) were not chosen: do not build them.

### 9bj.A Bundling the files (offline, one page)
1. `build.mjs`: add `'.mp3': 'binary'` to the esbuild `loader` (next to `'.md': 'text'`). The bytes go into `index.html`, so offline play, the service worker and the single-page test builds need no change. About 140 KB of audio, about 190 KB in the page.
2. New `src/audio/mp3.d.ts`: `declare module '*.mp3' { const bytes: Uint8Array; export default bytes; }` (like `src/ui/md.d.ts`). Check both tsconfigs pick it up (`npm run check`).
3. New `src/audio/samplefiles.ts`: imports the 11 files and exports `SAMPLE_FILES: Record<SampleName, Uint8Array>`. **Only `src/main.ts` imports it** (it calls `registerSamples(SAMPLE_FILES)` before `startApp`). `sfx.ts` and `engine.ts` must never import an `.mp3`: the unit tests load `sfx.ts` under tsx, which cannot load `.mp3`.
4. If `testbed/build.mjs` ends up bundling `samplefiles.ts`, add the same loader there. Today it does not.

### 9bj.B Sample player (`src/audio/engine.ts`)
1. `export type SampleName = 'card-down' | 'card-pickup' | 'card-pull-down' | 'card-pull-up' | 'shuffle' | 'slap' | 'sf-hadouken' | 'sf-shoryuken' | 'sf-yoga-fire' | 'sf-tiger' | 'sf-sonic-boom';`
2. `registerSamples(files)`: keeps the bytes. When the AudioContext is made (inside `make()`, after the buses, or through `onAudioReady`), decode each file with `ctx.decodeAudioData(bytes.slice().buffer)` (copy first: decoding detaches the buffer) into a `Map<SampleName, AudioBuffer>`. A file that fails to decode is skipped (warn once); its effect keeps its synth sound.
3. `playSample(name: SampleName, at: number): number | null`: a buffer source at gain 1 into the effects bus (`sfxOut()`), started at `at`; returns the buffer's duration, or `null` if it isn't decoded yet (then the caller plays the synth fallback).

### 9bj.C Effects (`src/audio/sfx.ts`)
1. A map `SAMPLE_FOR: Partial<Record<Sfx, SampleName>> = { play: 'card-down', deal: 'card-pull-up', trickDone: 'card-pull-down', pickUp: 'card-pickup', shuffle: 'shuffle', slap: 'slap' }`. In `fire()`: if the effect has a sample (or a `clip` was passed, 9bj.E) and `playSample` returns a duration, use it; otherwise run the old `FX[name]` (it stays as the fallback, so sound still works in the first moment before decoding finishes).
2. `DUR`: `shuffle` 0.67, `slap` 0.65, `pickUp` 0.55. For a slap that plays a Street Fighter clip, the busy time is that clip's length (use the duration `playSample` returns, or a fixed table of the lengths above).
3. `tap` becomes the felt tap. Replace `FX.tap` with this (the board's `cardHit` at strength 0.45, no pan):
```ts
tap() {
  const out = sfxOut(); const t = T(); const v = 0.45; const r = (a: number, b: number): number => a + Math.random() * (b - a);
  const snap = gain(0); const hp = filter('highpass', r(2500, 4000), 0.7); hp.connect(snap); snap.connect(out);
  env(snap, t, 0.0004, 0.5 * v, 0.006); noise(t, 0.012, hp);
  const body = gain(0); const bp = filter('bandpass', r(900, 1400), 1.2); bp.connect(body); body.connect(out);
  env(body, t, 0.001, 0.25 * v, 0.02); noise(t, 0.03, bp);
  const thud = gain(0); thud.connect(out); env(thud, t, 0.001, 0.22 * v, 0.035);
  const o = osc('sine', r(140, 190), t, t + 0.05, thud); o.frequency.exponentialRampToValueAtTime(70, t + 0.035);
},
```
4. The rules already in `sfx.ts` stay: one big effect at a time, small ones skipped under a big one, the music dips under the slap, nothing during Fast forward or Skip, `calm` catch-up, the effects switch and volume.

### 9bj.D Shuffle once (`src/ui/game.ts`, `startShuffle`)
Remove `sfx('shuffle', 750);`. The shuffle animation (`SHUFFLE_MS`) is unchanged.

### 9bj.E Street Fighter Easter egg (new `src/audio/egg.ts`, pure, no DOM)
Rule (user 2026-12-04 19:57, 20:01 and 20:07): a slap made **by a player with a Street Fighter name** plays one random clip of the five instead of the hard slap. A slap made by anyone else plays the hard slap, even if a Street Fighter name is at the table. **Everyone at the table hears the same sound for the same slap** (both kinds). "Ken" stays in the list (user 20:01). It is a secret: no setting, no text in the quick rules or the UI.
1. Name checked: the **slapper's** `sessionName` (the name shown at the table; the same on every phone). The slapper is the `slapper` of the `slapped` event (in the trick animation: the player of the off-suit card, the last play of the trick; check this against the rules engine). Computer players count too (none of today's computer names match). The slapped player's name doesn't matter.
2. `const EGG_NAMES = /\b(street ?fighter|ryu|ken|guile|sagat|dhalsim|chun[- ]?li|blanka|zangief|e\.? ?honda|honda|balrog|vega|bison|akuma|gouki|cammy|sakura)\b/i;` whole words, any case. So "Ken", "ryu", "Chun-Li", "Chun Li", "M. Bison", "E. Honda" match; "Kenny", "Ryan", "Vegan" do not.
3. `const EGG_CLIPS = ['sf-hadouken', 'sf-shoryuken', 'sf-yoga-fire', 'sf-tiger', 'sf-sonic-boom'] as const;`
4. `export function eggClip(slapperName: string, seed: string): SampleName | null`: `null` if the name doesn't match; otherwise `EGG_CLIPS[hash(seed) % 5]`, with a small fixed string hash (FNV-1a, 32-bit). **No `Math.random`**: every phone must pick the same clip.
5. The seed is public and the same on every phone: `` `${round}:${card ids of the slapped trick in play order}` ``.
   - Trick animation path (`game.ts`, the two `sfx('slap')` calls in the trick animation, about line 1236): the ids come from `TrickAnim.plays`; the slapper is the player of the last play (add a `slapper` field to `TrickAnim` from the `slapped` event if that is cleaner).
   - `eventSounds(events, withTrick = true)` path (no animation): the slapper from the `slapped` event; the ids of the `cardPlayed` events in that batch. If there are none, use `` `${round}:${slapper}:${slapped}` ``.
   - `round` is the session's current round number.
6. `sfx(name, delayMs = 0, opts?: { clip?: SampleName })`: the slap callers in `game.ts` pass `{ clip }` when `eggClip(...)` is not null. `eventSounds` gets what it needs through a new optional last parameter (`egg?: { nameOf: (id: PlayerId) => string; round: number }`), so `sfx.ts` stays free of UI state and the existing tests keep working.
7. Fast forward, Skip, effects off, `calm`: the egg follows the same rules as the normal slap.

### 9bj.F Tests
1. New `tests/audio/egg.test.ts`: the matches and non-matches in 9bj.E.2; a slapper without a Street Fighter name gives `null`; the same names and seed always give the same clip; 200 different seeds reach all five clips.
2. `tests/audio/eventsounds.test.ts` still passes unchanged; add cases: a slap by "Ryu" logs `slap` once; a slap by "Sam" of "Ryu" (Ryu slapped) logs `slap` once and plays no clip (the sound queue logs the effect name, not the clip).
3. Checks as in CLAUDE.md (no arena: card choices don't change). Browser checks once before the test build; any check that counts `shuffle` twice in `window.pubbySound.log` must be changed to once.

### 9bj.G Version, docs, test build
1. Version **3.11.0**. `PROJECT.md` 12b is already updated (this plan). Update `TODO.md` and `DEVLOG.md` when built.
2. Test build (single player is enough for items 1 to 8). Phone checklist:
   1. Menu buttons make a soft card tap, not the old blip. Buttons in a game still make no click.
   2. Starting a game or a new round: the shuffle plays **once**.
   3. Dealing: each card makes the recorded slide.
   4. Playing a card: recorded card put down. A joker still makes the jester sound.
   5. A trick with no slap: recorded slide to the pile. Picking up the waste pile or taking someone's cards: recorded pick-up.
   6. A slap: the new hard slap; the SLAP! pop-up and the music dip as before.
   7. Name yourself **Ryu** (or Ken): every slap **you** make plays one of the five Street Fighter clips, picked at random; slaps by the computer players (normal names) play the hard slap, including when they slap you. Name yourself something else: only the hard slap.
   8. Effects off: silent. Fast forward and Skip to end of round: silent.
   9. Online or Nearby, on the live app after push: when the Street Fighter-named player slaps, every phone hears the same clip; when anyone else slaps, every phone hears the hard slap.
   10. Installed app with the phone offline: all the new sounds still play.

### 9bj.H Where the sounds come from (for later, before Play Store; user 20:01: "I understand about permissions if the time comes")
- `card-down`, `card-pickup`, `card-pull-down`, `card-pull-up`: from KDE's KPatience (`kpat/sounds`). The project is GPL-2.0-or-later; the sound files' own licence is not stated in that repo. Check, or replace (for example with Kenney's CC0 casino pack), before publishing.
- `shuffle`: uploaded by the user (file name "oxidvideos-shuffling-deck-of-cards-522518"). `slap`: uploaded by the user ("freesound_community-hard-slap-46388"). Check each one's licence page before publishing.
- The five Street Fighter clips are Capcom's. They need Capcom's permission, or must be removed, before Pubby is published anywhere public (Play Store). GitHub Pages for the friend group is the user's call.
