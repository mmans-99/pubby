## 9ac. Version 2.33: seat discs with initials (option D) (PLAN, user 2026-11-13 22:46; BUILT 2.33.0, not committed; spec `PROJECT.md` 12o)

Built on the user's "Build CODE.md 9ac" (CLAUDE.md rules 1 and 2). Status: `seatInitials` and its tests, the layout, the discs and CSS done; `npm run check`, `npm test` (394 pass) and `npm run build` pass; headless screenshots at 384 × 730 (3, 5, 8 players), 320 × 568 (8) and 844 × 390 (5) checked by eye, no page errors. Build changes from the plan, all made for legibility: the count badge is `disc-count` (not `seat-count`, which the seat strip uses) and sits on the disc's upper corner, 1.3u out (plan said 1u), so it no longer covers two-letter tags; two-letter tags are 1u, three-letter tags 0.8u; tags compare every player in the session, the person included (so a bot named Soo-ah shows "So" when you are Sam). The user chose option D from the mock-ups of 2026-11-13 22:43: each other player's seat shows a round disc with their initial, the card count as a small badge on the disc, and the name under the disc. **Haiku builds this.** Follow the steps in order; do not change anything that is not listed. If something here does not match the code, stop and ask the user (do not guess).

What stays the same: your own seat (the "You · 13" pill), the fans of card backs, the waste pile, the last-trick corner, the middle zone, the tap areas (at least 44 × 44), `fitBox` and the collision rules (9w.3 rules 5 to 7), and every seat tag (host ★, dealer D, Away, place badge, thinking dots, computer icon).

### 9ac.0 Read first

- `src/ui/table.ts`:
  - `SeatSpot` (about line 116): `fan`, `bubble` (centre of the count bubble), `name` (top of the name line, with `align`), `hit`.
  - `seatLayout(n, box)` (about line 200): where each seat's fan, bubble and name go. Top edge: `bubble = { x, y: 0.95 * bh }`, `name = { x, y: by + 1.4u, align: 'center' }`. Left / right edges: `bubble.x = 0.95 * bh` in from the edge, `name` at the edge with `align: 'left'` / `'right'`.
  - `hitBox`, `bubbleBox` (2u square), `nameBox` (9u × 1.4u), `seatCollisions`, `fitBox`.
  - `roundTable` (about line 373): the seat loop (about line 400). For another player it pushes `edgeFan(...)`, a `span.seat-bubble` with the count, and a `span.seat-label` with `nameKids` (computer icon + `span.table-name`) and `seatTags(...)`.
- `src/ui/styles.css` (about line 915 to 950): `.seat-quiet`, `.seat-bubble`, `.seat-label`, `.table-name`, `.seat-quiet.turn .table-name` (gold), `.seat-quiet.away .table-name` (red), `.seat-quiet.out .seat-label` (half strength).
- Tests: `tests/ui/seats.test.ts` (no name or bubble in the middle, none over another, all inside the felt, tap areas 44 × 44), `tests/ui/layout.test.ts`.

### 9ac.1 Part A: the initials (new file `src/ui/initials.ts`, pure, no DOM)

Write one exported function:

```ts
/** CODE.md 9ac.1: the short tag on each seat's disc. Same input, same output. */
export function seatInitials(players: readonly { id: string; name: string }[]): Record<string, string>
```

Rules, in this order:

1. Clean each name: trim spaces. Split it into characters with `Array.from(name)` (so an accented letter or emoji counts as one character). Drop spaces inside it for the tag only (so "Soo ah" → "Sooah" for the tag; the name shown under the disc is unchanged). If the name is empty, use `?`.
2. Every player starts with **one character**: the first character, upper case (`toLocaleUpperCase()`).
3. If two or more players have the same tag (compare case-insensitively), **each of those players gets the first two characters**: the first upper case, the second lower case. Example: Mikhail and Maya → "Mi" and "Ma". Players whose first letter is not shared keep one letter (Soo-ah stays "S").
4. Still the same (for example Mikhail and Mike → "Mi" and "Mi"): those players get the first three characters ("Mik" and "Mik" is still the same, so go to rule 5). Never more than three characters.
5. Still the same after three characters (same start, or the same name twice): keep the one-letter tag and add a number by the order in `players`: "M1", "M2".
6. A name of one character just uses that character (it can't grow; rule 5 gives it a number if needed).

Who is compared: **every player in the session** (`s.players`), not only the players on this phone's screen, so a player's tag is the same on every phone and after the phone is passed. Use `sessionName` (the name shown at the table).

Tests, new file `tests/ui/initials.test.ts`:
- Soo-ah, Mikhail, Leila → S, M, L.
- Mikhail, Maya, Leila → Mi, Ma, L.
- Mikhail, Mike → "Mi" / "Mi" (same), then "Mik" / "Mik" (same), so rule 5: M1, M2.
- Mikhail, Mila → "Mi" / "Mi" (same), then "Mik" / "Mil" (different) → Mik, Mil.
- Sam, sam (same name, different case) → S1, S2.
- "  leila " → L. "Émile", "Eve" → É, E (different characters, so one letter each).
- One-character names "A", "Ab" → rule 3 gives "A" and "Ab" (different) → A, Ab.
- Empty name → "?".
- Eight players: every tag is different.

### 9ac.2 Part B: the seat layout (`src/ui/table.ts`)

1. The disc replaces the count bubble, **in the bubble's place**: `SeatSpot.bubble` stays the disc's centre (rename the doc comment to "Centre of the disc"; keep the field name `bubble` so the rest of the code still compiles).
2. Disc size: **2.6u** across (was a 2u bubble). Change `bubbleBox` to a 2.6u square around `bubble`, plus the badge (step 3): return the box that covers both (x from the disc's left to the badge's right, and so on).
3. The count badge: a circle **1.5u** across, centred **1u right and 1u up** from the disc's centre for the top and left edges, and **1u left and 1u up** for the right edge (towards the middle of the table, as in mock-up D). Hidden when the player is out.
4. The name goes **under the disc, centred**: in `seatLayout`, for every edge set `name = { x: bubble.x, y: bubble.y + 1.5u, align: 'center' }`.
5. `nameBox`: the name is **7u wide** (was 9u), 1.4u high, centred on `name.x`.
6. `hitBox` already joins the fan, the bubble box and the name box; with the new boxes it covers the disc and badge. Keep the 44 × 44 minimum.
7. Run the existing tests in `tests/ui/seats.test.ts` and `tests/ui/layout.test.ts`. They must pass unchanged: no disc, badge or name in the middle zone, none over another, over your pill, the waste pile or the last-trick corner, and all inside the felt (after `fitBox`). If one fails for some player count, change only the numbers in steps 2 to 5 (for example the badge offset 1u → 0.9u), never the tests, and write what you changed in `DEVLOG.md`.

### 9ac.3 Part C: drawing it (`src/ui/table.ts` `roundTable`, `src/ui/styles.css`)

1. In `roundTable`, work out the tags once per draw: `const tags = seatInitials(s.players.map((p) => ({ id: p.id, name: p.sessionName })))` (import from `./initials.ts`).
2. For another player (not `k === 0`), replace the `span.seat-bubble` with:
   ```ts
   h('span', { class: 'seat-disc', 'aria-hidden': 'true', style: rel(L.bubble.x, L.bubble.y) },
     h('span', { class: 'seat-initial' }, tags[id] ?? '?'),
     !out ? h('span', { class: `seat-count ${L.edge === 'right' ? 'at-left' : 'at-right'}` }, String(p.cardCount)) : null)
   ```
   The disc shows even when the player is out (at half strength, like the name now).
3. The name line (`span.seat-label`) stays as it is (computer icon, name, tags such as ★, D, Away, place, thinking dots), but it is now centred under the disc: use `translate:-50% 0` for every edge (the `align` is always `center` after 9ac.2 step 4), and class `al-center`.
4. The seat's `aria-label` keeps the full name (it already does, through `seatEl`).
5. CSS (`src/ui/styles.css`), next to `.seat-bubble` (leave `.seat-bubble` in place; it is no longer used by the table but other screens might use it, so check with a search before removing anything; if nothing else uses it, leave it anyway and note it in `DEVLOG.md`):
   ```css
   .seat-disc {
     position: absolute; translate: -50% -50%;
     width: calc(2.6 * var(--u, 11px)); height: calc(2.6 * var(--u, 11px)); border-radius: 50%;
     display: flex; align-items: center; justify-content: center;
     background: var(--cream); color: var(--ink); box-shadow: 0 1px 2px rgba(0, 0, 0, 0.35);
   }
   .seat-initial { font-weight: 800; line-height: 1; font-size: calc(1.2 * var(--u, 11px)); }
   .seat-disc .seat-count {
     position: absolute; top: calc(-0.35 * var(--u, 11px));
     min-width: calc(1.5 * var(--u, 11px)); height: calc(1.5 * var(--u, 11px)); padding: 0 0.2em; box-sizing: border-box;
     display: flex; align-items: center; justify-content: center; border-radius: 999px;
     background: var(--ink); color: var(--cream); font-size: calc(0.85 * var(--u, 11px)); font-weight: 800; line-height: 1;
   }
   .seat-disc .seat-count.at-right { right: calc(-0.35 * var(--u, 11px)); }
   .seat-disc .seat-count.at-left { left: calc(-0.35 * var(--u, 11px)); }
   .seat-quiet.turn .seat-disc { box-shadow: 0 0 0 3px var(--gold), 0 0 10px 2px rgba(242, 193, 78, 0.55); }
   .seat-quiet.away .seat-disc { box-shadow: 0 0 0 3px var(--danger); }
   .seat-quiet.out .seat-disc { opacity: 0.5; }
   ```
   Check the class name `seat-count` is not already used inside `.seat-quiet` for something else (it is used by the seat strip, `.seat-count` at about line 372 and 785 of `styles.css`). Because the new rules are scoped with `.seat-disc .seat-count`, the seat strip is not affected; check it still looks the same on the vote and swap screens (they use `seatStrip`).
6. A three-character tag ("Mik") must fit the disc: if it doesn't (in the headless check, 9ac.4), make `.seat-initial` smaller only when the tag has 3 characters (add class `three` and `font-size: calc(0.9 * var(--u, 11px))`).

### 9ac.4 Part D: checks and version

- `npm run check`, `npm test` (the new `tests/ui/initials.test.ts` plus all old tests), `npm run build`.
- Headless browser (Playwright, as in 9aa): a single-player game with 3, 5 and 8 players at 384 × 730 and 320 × 568, and one landscape 844 × 390. Screenshot each. Check by eye: every disc, badge and name visible and inside the felt; nothing over the trick in the middle, the waste pile, the last-trick corner or the "You" pill; the turn ring shows on the player whose turn it is.
- Version **2.33.0** in `package.json`.
- Update all five MD files: `PROJECT.md` 12o status; `CODE.md` 9ac status; `TODO.md` Phase 4n; `DEVLOG.md`; `CLAUDE.md` unchanged.
- Publish the test build to the usual private test link (`CLAUDE.md` rule 5). Do not commit or push until the user says "Push it".

### 9ac.5 Phone checklist (2.33)

1. Single player, 4 players (you + 3 computer players with different first letters): each other seat shows a disc with one letter, a dark count badge on the disc, and the name with the computer icon under it.
2. Rename two computer players so they start with the same letter (for example Mikhail and Maya): their discs show "Mi" and "Ma"; the others keep one letter.
3. The player whose turn it is has a gold ring on the disc.
4. A player who goes out: no badge, the disc and name fade, the place badge shows after the name.
5. 8 players: nothing overlaps; the trick in the middle is clear.
6. Network game: the same tags on every phone.
7. Landscape: the discs and names fit.
