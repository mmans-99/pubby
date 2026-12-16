## 9bl. Table styles: Modern pub, Clean modern, Speakeasy (PLAN, Opus, user 2026-12-08 13:16 to 14:10; spec `PROJECT.md` 12aj; written for Haiku; target **4.0.0**; APPROVED by the user 2026-12-08 14:12 ("Push it"); **BUILT 2026-12-08 by Haiku as 4.0.0, NOT committed or pushed**, see DEVLOG)

**What:** the whole app gets a new look, in three styles the player picks in Settings. Each phone keeps its own choice. **Modern pub** is the default for everyone, new players and existing ones after the update. The current green look is replaced, not kept as a fourth choice.

**Mockups (the source of truth for colours and fonts):** design canvas https://claude.ai/artifact/MvLWSTJzvf4eoe9AFWhSUj, boards **5 · Modern pub**, **3 · Clean modern** and **6 · Speakeasy**. Every value in 9bl.C comes from the `themes()` block in the canvas file `project/Board.dc.html` (keys `modernpub`, `modern`, `deco`). If a value here and the canvas differ, the canvas wins. A copy of those three blocks is in the claude.ai Project doc `claude/pubby-9bl-themes.md`, for a chat that can't open the canvas. Boards 1, 2, 4 and 7 were not chosen: don't build them.

**Only the look changes.** Layout, sizes, positions, animations, timings, pop-up logic, sounds and rules stay exactly as they are. No new screens, no markup changes except where named below. Line icons stay the same.

### 9bl.A Fonts, bundled for offline play
1. Make a temporary folder outside the repo, `npm i @fontsource-variable/fraunces @fontsource-variable/figtree @fontsource-variable/bricolage-grotesque @fontsource-variable/josefin-sans @fontsource/alfa-slab-one @fontsource/limelight` there, and copy these files into a new `src/ui/fonts/` (do **not** add the packages to `package.json`):

| File | Family name in CSS | Weights | Size |
|---|---|---|---|
| `fraunces-latin-wght-normal.woff2` | Fraunces | 100–900 | 37 KB |
| `fraunces-latin-wght-italic.woff2` | Fraunces (italic) | 100–900 | 46 KB |
| `figtree-latin-wght-normal.woff2` | Figtree | 300–900 | 20 KB |
| `bricolage-grotesque-latin-wght-normal.woff2` | Bricolage Grotesque | 200–800 | 41 KB |
| `josefin-sans-latin-wght-normal.woff2` | Josefin Sans | 100–700 | 29 KB |
| `alfa-slab-one-latin-400-normal.woff2` | Alfa Slab One | 400 | 19 KB |
| `limelight-latin-400-normal.woff2` | Limelight | 400 | 23 KB |

   Also copy each package's licence (SIL Open Font License) into `src/ui/fonts/` as `OFL-<family>.txt`. About 215 KB of fonts, about 290 KB in the page.
2. `build.mjs`: read each `.woff2`, base64 it, and build one `@font-face` rule per file (`font-display: swap`, `src: url(data:font/woff2;base64,…) format('woff2')`, `font-weight` range from the table, `font-style: italic` for the Fraunces italic). Put the rules where a new `/*FONTS*/` comment sits on the first line of `styles.css` (same idea as `/*STYLES*/`). The fonts are then inside `index.html`, so offline play, the service worker and the one-page test builds need no other change. If `testbed/build.mjs` builds its own page from `styles.css`, do the same there or strip `/*FONTS*/`.
3. Fallbacks in every stack: `'Fraunces', Georgia, serif`; `'Figtree', system-ui, sans-serif`; `'Bricolage Grotesque', system-ui, sans-serif`; `'Josefin Sans', system-ui, sans-serif`; `'Alfa Slab One', Georgia, serif`; `'Limelight', Georgia, serif`.

### 9bl.B Theme switch: variables on `<html data-theme>`
1. New `src/ui/theme.ts`, copied from the pattern of `src/ai/style.ts`: `type Theme = 'pub' | 'modern' | 'deco'`; key `pubby.theme.v1`; `theme()`, `setTheme(t)`, `normalizeTheme(x)` (anything unknown → `'pub'`); storage errors are ignored (the choice lasts for the visit). `applyTheme()` sets `document.documentElement.dataset.theme`.
2. `src/main.ts`: call `applyTheme()` before `startApp`, so the first screen is drawn in the right style with no flash.
3. `styles.css`: add new custom properties, set in three blocks `html[data-theme="pub"]`, `html[data-theme="modern"]`, `html[data-theme="deco"]` (pub values also in `:root`, so a missing attribute still looks right). **Add new names; don't reuse `--cream`, `--ink` and the others for something else**, because they are used in many places with different meanings. Then go through the hard-coded colours, fonts, radii and shadows in `styles.css` (about 107 colours) and point each piece that belongs to the look at a variable. Groups: page background and text; headings and logo; buttons (main, secondary, chips, seg buttons); sheets and pop-ups; the table rail, stitch and felt (`.round-table`, `.table-felt`, `::after`); card faces, court cards, joker; card backs (`.card-back`, edge fans, deck, flying cards); turn ring and your-turn glow; SLAP!-style pop-ups (SLAP!, HAHAHA!, PATHETIC!!!, Ultimate Badboy); places badges; the lobby, setup, stats and results screens. Leave colours that carry meaning (danger red on Remove, green Ready ticks, voice talk rings) unless the table below names them.
4. Nothing about the theme goes over the network or into saved games or recordings. Two phones in one game can use different styles.

### 9bl.C The three styles (values from the canvas)

| Piece | Modern pub (`pub`, default) | Clean modern (`modern`) | Speakeasy (`deco`) |
|---|---|---|---|
| Page background | `#14110e` | `#0c1214` | `#0b0b0c` with faint gold vertical lines every 40 px (`repeating-linear-gradient(90deg, rgba(216,182,92,.06) 0 1px, transparent 1px 40px)`) |
| Text / muted | `#f3ead8` / `#b5a68c` | `#e9efee` / `#93a3a2` | `#f1e7cf` / `#b7a985` |
| Accent (gold role) / text on it | `#d4a85a` / `#1b140c` | `#ffb547` / `#1a1204` | `#d8b65c` / `#0b0b0c` |
| Body font | Figtree | Figtree | Josefin Sans |
| Headline font (logo, titles, card ranks) | Fraunces 800 | Bricolage Grotesque 800 | Limelight 400 |
| SLAP!-style word font | Alfa Slab One | Bricolage Grotesque 800, letter-spacing -0.03em | Limelight, letter-spacing 0.06em |
| Logo | "Pubby" in Fraunces 800, accent colour | "Pubby" plus a dot in the accent colour (`.logo h1::after { content: '.' }`), white text, letter-spacing -0.04em. **Capital P** (user 13:58) | "PUBBY" (`text-transform: uppercase`), letter-spacing 0.08em, a thin gold line above and below |
| Main button | `#d4a85a` / `#1b140c`, radius 14px, Figtree 700 | `#ffb547` / `#1a1204`, radius 16px, Bricolage 700 | `#d8b65c` / `#0b0b0c`, radius 0, Josefin 700, uppercase, letter-spacing 0.1em |
| Secondary button / tile | `#221c16`, 1px `#3a3026`, radius 14px | `#172326`, 1px `#24363a`, radius 16px | transparent, 1px `#d8b65c` (tiles 1px gold at 50%), radius 0 |
| Rail | `#4a2a18`, 1px `#d4a85a` hairline outside, soft top highlight | `#0a2624`, 1px `#1d3d3a` outline | `#141414`, 1px gold outside plus a gold inner line 4px in |
| Stitch line | 1px solid brass at 35% | 1px white at 8% | 1px gold at 45% |
| Felt | `#1d4a36`, inner shadow `inset 0 0 40px rgba(0,0,0,.35)` | `#14514d` flat | `#0f3d33` with a faint gold sunburst from the bottom middle (canvas `felt`) |
| Player name plate | `#14110e` pill, text `#f3ead8` | `#0c1214` pill | black box, gold text, 1px gold border, radius 0 |
| Turn ring | 2px `#d4a85a` plus glow `0 0 14px rgba(212,168,90,.6)` | 2px `#ffb547` | black gap, 1px gold, glow `0 0 16px rgba(216,182,92,.7)` |
| Card face | `#fbf6ea`, no border, radius 10% of width | `#ffffff`, no border | `#f6efdc`, 1px `#b8923c` |
| Card ink black / red | `#1b1916` / `#b8322c` | `#111619` / `#e5484d` | `#121212` / `#9e2a2b` |
| Card rank font | Fraunces 800 | Bricolage Grotesque 800 | Limelight |
| Court cards (J, Q, K) | the big letter only, Fraunces 800 italic, no panel; hide `.crown` and `.crest` | the big letter only, Bricolage 800, no panel | gold letter on a black tile with a 1px `#b8923c` edge (the `.court` panel restyled; hide crown and crest) |
| Joker | same layout; colours: accent star, ink "JOKER" | same | gold star on ivory |
| Card back | `#fbf6ea` edge; inside bottle green `#1d4a36` with a brass diagonal lattice (canvas `backInner`) | amber `#ffb547` with fine dark diagonal lines | black with a gold sunburst, 1px gold edge |
| Sheets and small pop-ups | `#fbf6ea`, text `#1b1916`, muted `#6e6352`, radius 18px | `#162124`, 1px `#24363a`, text `#e9efee`, radius 20px | `#121212`, 1px gold plus a second gold line 5px out, text `#f1e7cf`, radius 0 |
| SLAP! box | `#b8322c`, word `#fbf6ea`, radius 18px, tilt -3° | `#e5484d`, word white, radius 24px | black, word gold, double gold frame, no tilt |
| HAHAHA! / PATHETIC!!! / Badboy box | accent `#d4a85a`, word `#1b140c`, tilt 2° | `#ffb547`, word `#1a1204` | gold box, black word, black-and-gold frame |
| YES / NO | `#1d4a36` / `#b8322c` | `#3ecf8e` (text `#06231a`) / `#2a3a3e` | gold / outline |
| Places badges 1st / 2nd / 3rd / Last | `#d4a85a` / `#c4c1b8` / `#b9794a` / `#b8322c` | `#ffb547` / `#c3ccd0` / `#d08a5a` / `#e5484d` | `#d8b65c` / `#c9c6bd` / `#b7814e` / `#9e2a2b` |

The comic sunburst, the black text outline and the hard drop shadow on SLAP! go in all three styles (the pop-up keeps its size, its "who slapped who" line and its timing). Every text and background pair must keep at least 4.5:1 contrast (3:1 for text 24 px and up). Check the muted greys on sheets.

### 9bl.D Settings › Table style
In `soundOverlay()` (`src/ui/sound.ts`), add a row **above** "Computer players": the title "Table style", with a line under it naming the chosen style, and three buttons side by side. Each button shows a small card back in that style (a 28×40 `.card-back` inside a `[data-theme-preview="…"]` wrapper that sets the same variables) with the name under it: **Modern pub**, **Clean modern**, **Speakeasy**. The chosen one has the check icon and the filled look, like the Computer players switch (9bb.A). Tapping one calls `setTheme`, `applyTheme` and `update({})`: the whole app changes at once, in or out of a game. No pop-up, no reload.

### 9bl.E Checks
1. `tests/ui/theme.test.ts`: the default is `pub`; unknown or missing values → `pub`; set then load keeps the value; storage errors don't throw.
2. New `testbed/theme_check.py` (Playwright, like the other browser checks), run for each theme: the home screen, a single-player table mid-trick, a SLAP! pop-up and the results screen. Assert `document.fonts.check('16px Fraunces')` (and the other families of that theme) is true **with the network blocked** (fonts are inside the page); `getComputedStyle` of `.logo h1` uses the theme's headline font; `html[data-theme]` is right after a Settings switch and after a reload. Save screenshots at the six sizes the screenshot script already uses. Add it to `run_checks.py`.
3. `testbed/flash_check.py` and the other checks must still pass unchanged (the look changed, the behaviour did not).
4. Note the new `index.html` size in the DEVLOG (it was 734 KB; expect about 1.03 MB).

### 9bl.F Version, docs, test build
Version **4.0.0** (a big visible change). Update the five MD files. Test build with this checklist:
1. Open the app: everything is in Modern pub (menu, setup, table, cards, pop-ups, results).
2. Settings › Table style: switch to Clean modern, then Speakeasy. The whole app changes at once; close and reopen the app, and the choice is kept.
3. In each style, play a single-player round: card numbers easy to read (10 fits), court cards show one letter, joker looks right, your turn and Ben's turn are clear.
4. In each style see SLAP!, HAHAHA!, PATHETIC!!!, a vote, round over and the results screen: nothing overlaps, flashes or is hard to read.
5. Phone landscape and an iPad (both ways): nothing cut off.
6. Flight mode, then reopen: the fonts still show (they're inside the app).
7. Online or Nearby with two phones on different styles: the game plays normally; each phone shows its own style.

### 9bl.G Fix round after the first phone test (PLAN, Opus, user 2026-12-08 14:40 to 15:10; written for a Haiku helper; still **4.0.0**; work on branch `table-styles`, **not main**; **BUILT 2026-12-08 by Haiku on `table-styles`, NOT pushed**: G.5 a346b4b, G.6 19d84e6 and 3 more, G.7 a9ed35c, G.1 to G.4 and G.8 486d55d; results in the DEVLOG)

**Why:** the first build (branch `table-styles`, 5c3ca2b) changed the colour variables for some pieces only. Many pieces still have hard-coded light or dark colours, so text and background clash: light text on white rows, cream text on cream pills, dark text on dark menus, old greens and the old red card back left over. User (14:43): "The UI colours clash or too dark. Even the pop ups, you need to check all of them and then get the colours right." Opus checked screenshots of every screen the browser checks reach, in all three styles, plus the user's phone screenshots.

**Source of truth for every value:** the mockup file, now in the repo at `design/9bl-board.dc.html` (`themes()` block, keys `modernpub` = `pub`, `modern`, `deco`). Use its values; don't guess. Keys that matter here: `btnS`, `tile`, `chip`, `plate`, `turnTag`, `panel`, `panelHead`, `panelMuted`, `yes`, `no`, `tabOn`, `tabOff`, `note`, `backOuter`, `backInner`, `slap`, `haha`, `court`.

**G.1 Surfaces and text always come as a pair.** In `styles.css`, add these variables to `:root` and the three `html[data-theme]` blocks (values from the mockup keys named):

| Variable pair | Used for | pub | modern | deco |
|---|---|---|---|---|
| `--t-sheet` / `--t-sheet-ink` / `--t-sheet-muted` | sheets, small pop-ups, Settings, rules, vote sheet, take sheet, menu dropdown | `panel` (`#fbf6ea` / `#1b1916` / `#6e6352`) | `panel` (`#162124` / `#e9efee` / `#93a3a2`) | `panel` (`#121212` / `#f1e7cf` / `#b7a985`) |
| `--t-row` / `--t-row-ink` / `--t-row-line` | rows inside a sheet (vote rows, YES/NO count rows, standings rows, menu items) | `#f3ecdc` / `#1b1916` / `#e2d6bd` | `#1c2a2e` / `#e9efee` / `#24363a` | `#0b0b0c` / `#f1e7cf` / `rgba(216,182,92,.35)` |
| `--t-tile` / `--t-tile-ink` / `--t-tile-line` | secondary buttons on the page (home menu, setup, results), result panels, cards on the results screen | `tile` (`#221c16` / `#f3ead8` / `#3a3026`) | `tile` (`#172326` / `#e9efee` / `#24363a`) | `tile` (transparent / `#f1e7cf` / `rgba(216,182,92,.5)`) |
| `--t-chip` / `--t-chip-ink` | top-bar chips (R1, First to 10, Too slow!!, stack count), small badges | `#221c16` / `#f3ead8` | `#24363a` / `#e9efee` | `#0b0b0c` / `#d8b65c` with 1px `#d8b65c` border |
| `--t-pill` / `--t-pill-ink` | info pills on the felt and inside SLAP-style pop-ups ("Ken slapped Ravi", "Ravi picks up 4 cards", "Sam leads", "Tap anywhere", name plates) | `plate` (`#14110e` / `#f3ead8`) | `plate` (`#0c1214` / `#e9efee`) | `plate` (`#0b0b0c` / `#d8b65c`, 1px gold border, radius 0) |
| `--t-yes` / `--t-yes-ink`, `--t-no` / `--t-no-ink` | YES/NO buttons, the YES/NO result rows and the big YES!/NO! word | `yes`/`no` from mockup | `yes`/`no` | `yes`/`no` |
| `--t-tab-on` / `--t-tab-on-ink`, `--t-tab-off-ink` | Places / Points / Awards tabs, Manual / Auto | `tabOn`/`tabOff` | `tabOn`/`tabOff` | `tabOn`/`tabOff` |

**Rule for every rule in `styles.css`:** if a rule sets a background from this list, it also sets the matching `-ink` colour, and every text inside it inherits (no hard-coded `color` on children except muted text, which uses the matching `-muted` or `opacity: .75`). Never pair a theme ink with a fixed background or the other way round.

**G.2 Pieces to fix (all seen in screenshots; check each one in all three styles):**
1. **Menu dropdown** (☰, "Home (game is kept)", "End this game"): `--t-sheet` + ink. Now dark text on dark.
2. **Top-bar chips** ("R1", "First to 10", "Too slow!!", target and stack chips): `--t-chip`. "R1" and "Too slow!!" are invisible now.
3. **Home, setup, profiles, past games:** secondary buttons use `--t-tile` (they are cream in all three now). Speakeasy: **only the main button** is uppercase with wide letter-spacing (`btnP`); secondary buttons use `btnS` (no uppercase, 0.04em), so "Play against the computer" fits on one line.
4. **Main action button at the bottom of the table** ("Pick a card to lead", "Pick a card"): must fit at 320 px wide and in landscape. In Speakeasy use letter-spacing 0.06em (not 0.1em) on this button and `text-overflow: ellipsis` must never trigger at 320 px or 740×360 ("PICK A C…" now).
5. **SLAP!, HAHAHA!, PATHETIC!!!, Ultimate Badboy pop-ups:** the lines under the word ("Ken slapped Ravi", "Ravi picks up 4 cards and leads", "Tap anywhere") use `--t-pill` (cream on cream now).
6. **Place pop-up** ("Kenji came 1st!"), **YES!/NO! result**, **tie** ("No majority"), **take**, **watch**: `--t-sheet`; the YES 4 / NO 0 rows use `--t-yes`/`--t-no` at 15% mixed into `--t-row` with `--t-row-ink` text (white and pink rows now); the big YES! word uses `--t-yes` (old green now in Speakeasy).
7. **Vote sheet** ("Play to 10?", "Deal again?"): rows `--t-row` with `--t-row-ink` names (names invisible in Clean modern and Speakeasy now); "Waiting" chips `--t-chip`; the green "You asked" note uses `note` from the mockup.
8. **Round results screen** (Places / Points / Awards): the bottom Ready panel is old green; the Ready rings, "Waiting for 3" button (olive with dark green text now), "Ultimate Round vote" (cream) and "End the game" all move to the theme: panel `--t-tile`, main button `btnP`, other buttons `btnS`. Tabs `--t-tab-*`.
9. **Game-over screen:** the standings table header and Player/Total columns are old green: use `--t-row` and `--t-accent` for the header line.
10. **Waste pile** and **any card back still red** (`.waste`, deck, flying cards): use the theme's card back (`backOuter`/`backInner`), same as the hands.
11. **Landscape side bar** (the left rail of buttons in 740×360 and 844×390): old green; use `--t-page` with a 1px `--t-tile-line` edge.
12. **Music and sound volume pop-up** (grey slider panel from the speaker button during a game): `--t-sheet`, slider track `--t-row-line`, thumb `--t-accent`.
13. **Settings sheet:**
   - The head row ("Settings" and "Close") stays fixed while the rest scrolls: `position: sticky; top: 0; z-index: 1; background: var(--t-sheet)` with a 1px `--t-row-line` bottom edge. Now the title scrolls over the sliders.
   - Sliders, toggles and the Classic / Like people buttons use the theme (`--t-accent` for on, `--t-row-line` for the track); the old green fill goes.
14. **Clean modern turn glow on a side fan:** the glow is a solid amber block now. Use the mockup `ring` only on the seat circle, and on the fan `filter: drop-shadow(0 0 8px rgba(255,181,71,.55))`, never a filled background.
15. **Your-turn tag** in Speakeasy: `turnTag` from the mockup (gold Limelight text, no box).

**G.3 Settings button and title (user 14:43):** the round button at the top right that opens this sheet shows a **gear** icon, not the speaker. Add `gear` to `src/ui/icons.ts` (Lucide "settings" path, our own copy of the path text: `<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>`; Lucide is ISC licensed, add a one-line credit comment). The button's `aria-label` and the sheet title and `aria-label` become **"Settings"** (it holds sound, table style, computer players and recordings now). The mute icon state on that button goes; sound on/off stays inside the sheet. Update any check that finds the button by the old label.

**G.4 Picture cards (user 15:05: "go with your option A"):** Modern pub and Clean modern show the court panel again: crown, big letter, suit (as in 3.12), restyled. Speakeasy keeps its gold letter on a black tile (unchanged).
- Crown: `--t-accent` fill with a 1px `--t-face-ink` outline (`stroke-width` 3 in the 100×50 viewBox, `paint-order: stroke`), width 38cqw.
- A hairline rule under the crown: 1px `--t-accent`, 44cqw wide.
- Letter: the style's headline font (pub: Fraunces 800 italic; modern: Bricolage Grotesque 800), 40cqw, card ink colour (red for hearts/diamonds).
- Suit under the letter: 18cqw, card ink colour.
- Remove the rule that hides `.crown` and `.crest` for `pub` and `modern`. Mockup: https://claude.ai/artifact/QDmhEmnEvUDshmG1AwxNUY (option A row).

**G.5 Tests that fail on Windows (found 2026-12-08; not caused by 9bl):** this PC checks files out with Windows line endings (`core.autocrlf=true`), and `tests/ai/attitude.test.ts`, `tests/ai/grudge.test.ts`, `tests/ai/takeask.test.ts` split `catch-phrases.md` on `'\n'` (each phrase keeps a `\r`), and `tests/ui/popupevents.test.ts` looks for `'\n}\n'`. Fix: add `.gitattributes` with `* text=auto eol=lf` (plus `*.woff2 binary`, `*.png binary`, `*.mp3 binary`), then `git add --renormalize .` in its own commit. The app is fine (it trims each line). After this, `npm test` must pass with no failures.

**G.6 Browser checks on Windows:** the checks were written for Linux. In `testbed/`: use Playwright's own Chromium when `/usr/bin/google-chrome` is missing (one helper used by every script); write screenshots to `testbed/shots/` (git-ignored), not `/tmp`; `run_checks.py` runs `npm` with `shell=True` on Windows; set `PYTHONIOENCODING=utf-8` for child scripts. `lobby_check.py`: compare `text_content()` of `main h1`, not `inner_text()` (Speakeasy shows "PUBBY" in capitals, so 4 checks fail now). `lobby_check.py` also needs `opencv-python-headless` (installed here).

**G.7 New check: no text the eye can't read.** In `testbed/theme_check.py`, for each style, visit: home, New game setup, Profiles, Past games, Multiplayer lobby (host), a single-player table mid-trick, the ☰ menu open, Settings (scrolled to the bottom), rules (?), the volume pop-up, a SLAP! pop-up, a place pop-up, a vote sheet, a YES! result, round results (each tab), game over; and the table at 740×360. On each, run a script that takes every visible element with its own text, reads its `color` and the first ancestor `background-color` that isn't transparent (skip elements over a gradient or image), and fails when contrast is under 4.5:1 (3:1 for text 24 px and up, or bold 19 px and up). Print the failing element, its text, both colours and the ratio. Save one screenshot per screen per style in `testbed/shots/theme/`. Every screen in every style must pass.

**G.8 Clean modern red:** keep the mockup red `#e5484d` for card pips and the SLAP! box (big shapes, 3:1 is enough), but for **text** (red card numbers at index size; white text on the 4th-place badge means the badge fill) use **`#cf3a40`** (4.85:1 against white, checked) in Clean modern only. It looks almost the same as the mockup red. Open question 12aj-Q1 in `PROJECT.md`: build with `#cf3a40` unless the user says otherwise.

**Order:** G.5 first (own commit), then G.6, then G.7 (the check will fail on the current build: that's the list to fix), then G.1 to G.4 until G.7 passes in all three styles, then the full checks (`CLAUDE.md` Checks). Commit to `table-styles` only, never main. Don't merge. Give the coordinating session the shot folder and the G.7 result.

**Phone checklist for the next test build:** the 7 items from 9bl.F, plus: the ☰ menu, the R1 chip, the vote sheet names, the SLAP! lines, the round results Ready panel and the volume pop-up are readable in all three styles; Settings has a gear and its title stays put when you scroll; J, Q, K show crown, letter and suit in Modern pub and Clean modern; "Pick a card to lead" fits in Speakeasy.

### 9bl.H Second phone test: Classic style, Speakeasy fixes, pop-up preview (RELEASED in 4.0.0, merged into main 2026-12-09; BUILT by a Haiku helper, 2026-12-08, commits 8d08a1b (H.1, H.2) and d9622ac (H.3, H.4); H.5 docs and checks in the next commit; still **4.0.0**; branch `table-styles`, **not pushed, not main**. Plan was: Opus, user 2026-12-08 22:15; written for a Haiku helper)

**What was built (as planned, with these notes):** H.1 and H.2 are `styles.css` rules at the end of the file. H.3: `popupParts` in `game.ts` (the pop-up body builder moved out of `popupLayer`), `previewpops.ts` (sample session from `createSession`, plus `callVote` for the vote sheet; the preview is drawn from `app.ts` on any screen, state is not touched), `voteSheetPreview` in `roundstart.ts`, the test-only button in `sound.ts` (`__PUBBY_TEST__` from `build.mjs`). H.4: `:root` and `html[data-theme="classic"]` share one block (same values, the `:root` rule has no `--t-` values of its own); Classic-only rules follow the pub-block rules; `main`'s hard-coded values are the source. H.4.4 compare: `testbed/classic_shots.py` (shots in `testbed/shots/classic/`, side-by-side pictures there too). The worktree was removed after the check.

**Not in the plan, found on the way:** `theme_check.py` names the static blocks by `classic`, reads `:root, html[data-theme="classic"]` as Classic; `flash_check.py` runs the preview pass first (needs `PUBBY_TEST=1`); `run_checks.py` runs a plain `npm run build` first, so the test-only button is absent in those runs.


**User's phone test (22:11):** Speakeasy SLAP! is hard to read; in Speakeasy the round note ("Round 1 · first to 10 points", shown when R1 is tapped) has no background; Modern pub and Clean modern look fine. User answers (22:15): keep the original look as a 4th style, **Classic, the default**; a "Show all pop-ups" button **in test builds only**.

**H.1 Speakeasy SLAP! (cause found).** `.slap-word` has `-webkit-text-stroke: 3px var(--ink)` and `text-shadow: 5px 5px 0 var(--ink)`. On the Speakeasy black box (`--t-slap-burst: #121212`) the dark stroke eats the thin Limelight letters and the shadow shows as a grey ghost copy. Add to `styles.css`: `html[data-theme="deco"] .slap-word { -webkit-text-stroke: 0; text-shadow: 0 0 0 transparent, 3px 3px 0 #6b5420; }` (gold letters, a dark-gold offset shadow, no stroke). Same for `.pathetic-word` and the HAHAHA!/Badboy `.slap-word` in Speakeasy only if they show the same ghost in the H.3 preview screenshots. Also the `.popup.slap` border in Speakeasy: `border-color: var(--t-accent)` (it is `var(--ink)`, dark on dark). Other styles unchanged.

**H.2 Speakeasy round note (cause found).** `.round-note` uses `background: var(--t-tile)`, and Speakeasy sets `--t-tile: transparent`. Add `html[data-theme="deco"] .round-note { background: var(--t-note); color: var(--t-note-ink); box-shadow: inset 0 0 0 1px var(--t-note-line); }`. Check the "What happened" panel under it in the same way: if its text sits on a transparent background in Speakeasy, give it `var(--t-note)` too. Other styles unchanged.

**H.3 "Show all pop-ups", test builds only.**
1. `build.mjs`: new define `__PUBBY_TEST__: JSON.stringify(process.env.PUBBY_TEST === '1')` (declare it next to `__PUBBY_SERVER__`'s declaration). Test builds are made with `PUBBY_TEST=1 npm run build`; the real app (no env) has it `false`, and the button code must not show.
2. Settings sheet (`src/ui/sound.ts`), straight under the Table style row, only when `__PUBBY_TEST__`: a secondary button "Show all pop-ups (test build)". It closes Settings and shows, one after another (tap to go to the next, the normal tap-to-close), in the current style: SLAP!, HAHAHA!, PATHETIC!!!, Ultimate Badboy, the round-end pop-up ("Round over"), a place pop-up, the vote alert (with Vote now), the vote sheet with YES/NO, and the YES! result. Use the **existing** render functions for each (they are in `src/ui/game.ts`, `src/ui/roundend.ts`, `src/ui/roundstart.ts`; pop-ups go through `layer()` in `src/ui/layers.ts`), with sample names (Amy, Ben, Cat) and no game running: nothing is saved, sent or counted. Works from the home screen and mid-game (mid-game it must not change the game).
3. If one of these can't be drawn without a real game state, don't fake one by hand: stop and report which one and why.
4. `testbed/flash_check.py`: per the pop-up rule, add the preview pop-ups, built with `PUBBY_TEST=1`.

**H.4 Classic style (the 3.12.0 look), the default.**
1. `src/ui/theme.ts`: `Theme = 'classic' | 'pub' | 'modern' | 'deco'`; `THEMES` starts with `'classic'`; `normalizeTheme` returns `'classic'` for missing or unknown values (was `'pub'`). Someone who already picked a style keeps it. `src/ui/sound.ts` `THEME_NAMES.classic = 'Classic'`, first in the Table style list. Update `tests/ui/theme.test.ts` (default is now `classic`).
2. `styles.css`: `:root` takes the Classic values (so no attribute = Classic), plus a block `html[data-theme="classic"], [data-theme-preview="classic"]`. The pub values move into their own `html[data-theme="pub"]` block if they aren't there already (they must not change).
3. **Source of truth:** `main`'s `src/ui/styles.css` (3.12.0), read with `git show main:src/ui/styles.css`. For each `--t-*` variable, use the value that piece had on main (each one replaced a hard-coded value; `git diff main -- src/ui/styles.css` shows which). Fonts: the old system fonts (as on main, e.g. Georgia, Impact, system-ui), not the bundled ones. Where 9bl changed a **rule** rather than a colour (court cards, card back, logo, SLAP! shape, places badges), add `html[data-theme="classic"] …` rules that restore the main look. Kept in every style, Classic included: the gear Settings button, the sticky Settings title, the Table style row.
4. **Check:** build `main` in a separate worktree (`git worktree add ../pubby-main main`, `npm ci`, `npm run build`) and take screenshots at 390×844 of: home, single-player table mid-trick, a SLAP! pop-up, results; then the same screens in this build on Classic. Put them side by side in `testbed/shots/classic/`. They must look the same apart from the gear and the Table style row. List any difference you could not remove. Remove the worktree after.
5. `testbed/theme_check.py`: add Classic to the styles it checks (contrast, reload keeps it, default with no saved choice is Classic). A Classic contrast failure that main also has is reported, not fixed (that's the original look); list them.

**H.5 Checks and docs.** As in `CLAUDE.md` Checks (`npm run check`, `npm test`, `run_checks.py --since origin/main`). Update `TODO.md`, `DEVLOG.md` ("Haiku, build of plan 9bl.H"), the status line of this section and `PROJECT.md` 12aj. Commit on `table-styles` only. No push, publish or merge. Build the test page with `PUBBY_TEST=1 npm run build` at the end and say so.

**H.6 Dark-ink burst words (user phone test 2026-12-08 23:35, Opus).** In Modern pub and Clean modern, HAHAHA!, PATHETIC!!! and Ultimate Badboy!! are hard to read: the words are dark (`--t-haha-ink`) and `.slap-word` (and `.pathetic-word`, if it has its own) adds `-webkit-text-stroke: 3px var(--ink)` and `text-shadow: 5px 5px 0 var(--ink)`, a dark copy offset behind dark letters, so the two merge into a blur. Fix in `styles.css`, for `pub` and `modern` only (Classic stays the 3.12 look; Speakeasy is already fixed by H.1): on `.popup.haha .slap-word`, `.popup.badboy .slap-word` and `.popup.pathetic .pathetic-word` set `-webkit-text-stroke: 0; text-shadow: 3px 3px 0 rgba(255, 248, 230, 0.75);` (dark letters, a light offset shadow). SLAP! (light letters on red) is unchanged. Check with the "Show all pop-ups" preview screenshots in both styles (390x844) and send them with the report.

**H.6 BUILT (Haiku helper, 2026-12-08).** Done as planned, with one change: the selectors are scoped to `html[data-theme="pub"]` and `html[data-theme="modern"]`, so Classic and Speakeasy are untouched (the plan's unscoped selectors would have changed Classic). Screenshots: `testbed/shots/preview-h6/` (`pub-*` and `modern-*`: haha, pathetic, badboy). `theme_check.py`: 158 passed, 6 failed, all known Classic.

**H.7 Reactions button: a minimal speech bubble (user 2026-12-08 ~23:50).** The 😂 reactions button is the only colour emoji among the line icons and looks out of place. User chose a minimal speech bubble like the rest of the icons.
1. `src/ui/icons.ts`: add to `PATHS` `chat: '<path d="M20 11.5a8 8 0 0 1-11.7 7.1L4 20l1.3-4.1A8 8 0 1 1 20 11.5z"/>'` (a round bubble with a small tail, stroke only, same stroke as the others). Update the file's header comment (no emoji left on buttons).
2. `src/ui/game.ts` `reactionsToggle`: show `icon('chat')` when closed and `icon('x')` when open, in place of `'😂'` / `'✕'`. Labels unchanged. The 😂 inside the reactions sheet ("😂 Laugh") and the floating reactions stay emoji.
3. `styles.css`: `.reactions-toggle` (and `.emoji-btn` if it is the same button) looks like the top-bar `.icon-btn` buttons (gear, ?) in each of the four styles: the same fill, icon colour and ring as those, keeping its current size and position. The icon is about 55% of the button's width. Open state (`.on`): as the other `.icon-btn.on`.
4. Update the comments in `game.ts` that say "the 😂 button" to "the reactions button" only where you touch code; leave other comments.
5. Screenshots at 390×844 and 844×390 in all four styles of the table with the button closed and open, in `testbed/shots/react-btn/`. Run `testbed/flash_check.py` and `testbed/popups_check.py` too (they may look for the 😂 text: update the selector to `.reactions-toggle` if so, not the behaviour).

**H.7 BUILT (Haiku helper, 2026-12-08).** Done as planned. `icons.ts`: `chat` added, header comment updated. `game.ts` `reactionsToggle`: `icon('chat')` closed, `icon('x')` open; the comment above it updated. `styles.css`: `.reactions-toggle` takes the top-bar `.icon-btn` fill (`rgba(0,0,0,0.25)`) and icon colour (`--cream`), no ring (`.icon-btn` has none); `.on` is `.icon-btn.on` (accent). The `.on` font-size shrink and the rail's `.on` shrink are removed so the X keeps the icon size (the `.ic` is 1.15em, so the existing 1.6rem gives ~55% of 54px). The emoji in the sheet ("😂 Laugh") and the floating reactions are unchanged. No testbed selector used the emoji (only comments and `.reactions-toggle` / `.react-inline`), so no selector changes. Screenshots: `testbed/shots/react-btn/` (`<style>-<w>x<h>-closed.png` and `-open.png`, four styles, both sizes).

**Phone checklist for the next test build:** a fresh open starts in Classic and looks like 3.12 (apart from the gear); Settings › Table style lists Classic, Modern pub, Clean modern, Speakeasy; "Show all pop-ups (test build)" shows every pop-up in each style, all readable; Speakeasy SLAP! letters are clean (no grey ghost); in Speakeasy, tap R1: the round note has a solid background.
