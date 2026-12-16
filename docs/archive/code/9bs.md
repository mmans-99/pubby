## 9bs. Picture card decks: the user's six AI-made decks replace the drawn cards (PLAN, Opus, user 2026-12-12 "Let's put in the new decks. We'll keep the old ones in the repo but not in game"; written for a Haiku helper; target **4.4.0**; APPROVED by the user 2026-12-12 ("Yes go ahead"); 9bs.A done by Opus) Phone-tested by the user and PUSHED as 4.4.0 on 2026-12-12 (with 9bs.H).

**Status (2026-12-12, Haiku build): BUILT, not committed; version 4.4.0.** Built as the plan says, with these small choices: (1) the card corner radius is `6% / 4.3%` (a percentage of the card's own box), not `cqw`: `cqw` on the card itself would read the container outside it; (2) jokers keep the `joker` class and the same aria-label as before; (3) `shape()` is exported from `cards.ts` for `cards-drawn.ts`, which keeps its own copy of the suit paths; (4) the card download and the music download both start 5 s after start (the card one is registered first), so they run side by side, not one after the other; (5) no existing check needed a change for 9bs.F.2 (none looked for `.idx`, `.court`, `.pip-big` or `.jstar`); (6) `card_check.py` does not test flight mode (it needs the live app, as 9br.G.3 does). Checks: see `DEVLOG.md` 2026-12-12 (Haiku, build of plan 9bs).

Every card face, joker and card back in the game becomes a picture from the user's decks (`design/music-styles/decks/`, checked 2026-12-12). The drawn cards (SVG pips, crowns, star joker, gradient backs) stay in the repo, unused. The pictures are used exactly as made: the app draws nothing on top of them (no corner, no pip, no crown).

### 9bs.A The card files (done by Opus before the build, not by the helper)
1. 54 files per style, 400 × 560 WebP (quality 85, rounded corners transparent, radius 24 px), 3.9 MB in all, in `src/pwa/cards/<theme>/`, where `<theme>` is the Theme id: `classic`, `pub` (Modern pub), `modern` (Clean modern), `deco` (Speakeasy), `neon`, `warehouse`.
2. Names follow the card ids: `spades-14.webp` … `diamonds-2.webp` (ace = 14), `joker.webp` (every joker id uses it), `back.webp`.
3. The cutting script stays in the scratchpad (the source sheets are 86 MB and are not committed); the cut files are the source of truth.

### 9bs.B Build and offline cache (`build.mjs`, `src/pwa/sw.js`, new `src/ui/carddownload.ts`)
1. `build.mjs` copies `src/pwa/cards` to `dist/cards`, the same way it copies music.
2. `sw.js`: a `pubby-cards-v1` cache, handled exactly like `pubby-music-v1`: requests whose path contains `/cards/` are cache first; a miss is fetched, saved and returned; the activate clean-up keeps `pubby-cards-*`.
3. New `src/ui/carddownload.ts`, a copy of `musicdownload.ts` for `CARD_PATHS` (a list in new `src/ui/cardfiles.ts`, all 324 paths, built from THEMES × card names, not typed out). The style in use first. Started from the same place as `startMusicDownload`, 5 s after start, before the music (cards are small and needed offline more).

### 9bs.C Card faces (`src/ui/cards.ts`)
1. `cardImage(id)`: returns `cards/${theme()}/${name}.webp` (name: `joker` for any joker id, else the card id).
2. `cardFace(c, extra)` returns `div.card` (same classes, aria-label and red class as now, so every caller and check that looks for `.card`, `.red`, `.dim`, `.selected`, `.locked`, `.playable` works unchanged) holding only `<img class="card-img" src=… alt="" decoding="async" draggable="false">`.
3. If the picture fails to load (`error` event), the img is removed and the card shows its short label in plain text (`shortLabel(c)`, suit symbols followed by U+FE0E so they never turn into emoji), class `card-text`. Never the drawn design.
4. A change of table style re-renders, as now, so the pictures follow the style.

### 9bs.D Old drawn cards kept, unused (`src/ui/cards-drawn.ts`, `src/ui/cards-drawn.css`)
1. Move `SUIT_PATH` (copy), `CROWN_PATH`, `STAR_PATH` and the old `cardFace` body (renamed `drawnCardFace`) into new `src/ui/cards-drawn.ts`. Nothing imports it; it must still pass `npm run check`. Head comment: "The drawn cards used up to 4.3. Not used in the game since 4.4 (9bs); kept by the user's choice."
2. `suitShape` and `SUIT_PATH` stay in `cards.ts` (other screens use suit icons).
3. Move the CSS rules only the drawn faces use (`.card .idx …`, `.card .pip-big`, `.card .court …`, `.card.joker …`, `.card.tiny-card .idx/.pip-big/.court/.jstar`, `.lt-corner .lt-card.tiny-card .idx …`) into `src/ui/cards-drawn.css`, which the build does not include. The `--t-back-art` values stay in the theme blocks (unused).

### 9bs.E Card styles (`src/ui/styles.css`)
1. `.card`: `border: 0; background: var(--t-card); border-radius: 6cqw / 4.3cqw` (matches the pictures' corners); keep the shadow. `.card .card-img { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }`. While a picture loads the card is the plain card colour.
2. `.card.card-text`: centred bold text, 24cqw, `var(--t-card-ink)`; red suits `var(--t-card-red-ink)`.
3. Tiny cards (26 px, last-trick row): show the picture's top-left corner, enlarged, so the rank and suit can be read: `.card.tiny-card .card-img { width: 300%; height: 300%; inset: auto; left: 0; top: 0; }` (the corner of the user's own picture, nothing drawn).
4. Card backs: each theme block gets `--t-back-img: url("cards/<theme>/back.webp")`. `.card-back`, `.edge-back`, `.waste-pile` and `.table-middle .deck .card-back` use `background: var(--t-back-img) center / 100% 100% no-repeat, var(--t-back)` and `border: 0`; the border radius follows the card (`6% / 4.3%`). The Settings style previews use the same rule, so each shows its own back.

### 9bs.F Checks
1. New `testbed/card_check.py`: all 324 files exist in `dist/cards`, each 400 × 560 WebP; with each of the six styles, a game screen (served over http, like `music_play_check.py`) shows `img.card-img` for every hand card with `naturalWidth` 400 and a `src` under `cards/<theme>/`; the deck back's computed background holds `cards/<theme>/back.webp`; a blocked picture shows `.card-text` with the right label.
2. Update any check that looked for `.idx`, `.court`, `.pip-big` or `.jstar` to look for `img.card-img` instead (`theme_check.py`, `flash_check.py`, unit tests: whatever `npm test` and `run_checks.py --since origin/main` show).
3. Add `card_check.py` to `run_checks.py`.

### 9bs.G Version, docs, test build
1. 4.4.0. MD files: `PROJECT.md` 12aj (card faces are now pictures), `TODO.md`, `DEVLOG.md` ("Haiku, build of plan 9bs").
2. Test build checklist for the user: every style's hand, felt, last-trick corner, deck, other players' backs and Settings previews show the new pictures; switching style changes every card at once; with the joker rule on, the joker is the style's joker; after one online start, flight mode still shows every style's cards.

### 9bs.H No blank flash when a card is played (user 2026-12-12: "split second lag for the card details to appear", approved "Yes, as long as it's quick"; still 4.4.0)
1. `src/ui/cards.ts`: new `preloadDeck(t: Theme)`. For each of the 54 names (export `NAMES` from `cardfiles.ts` as `CARD_NAMES`), make `new Image()`, set `src = cardPicturePath(t, name)`, call `img.decode().catch(() => {})`, and keep the images in a module-level array that replaces the previous one (so the decoded pictures stay in memory). Does nothing if called again for the same theme.
2. `cardFace`: `decoding: 'sync'` instead of `'async'`.
3. `src/ui/sound.ts`: call `preloadDeck(theme())` in `setupSound()` before `startCardDownload`, and in the table style `onclick` after `applyTheme()`.
4. Checks: `npm run check`, `npm test`, `PUBBY_TEST=1 npm run build`, `python testbed/card_check.py` only. Nothing else.
