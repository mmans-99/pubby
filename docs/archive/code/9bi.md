### 9bi AI recordings panel matches the game (plan, 3.10.1, for Haiku; Opus 2026-12-04)

User 2026-12-04 (phone screenshot, Past games): the "AI recordings" box is a big white box that does not fit the game.

**Cause.** `recordingsRow()` in `src/ui/recordings.ts` builds `section.card.record-row`. `.card` is the playing-card face style (`styles.css` "2.24 card faces"): cream background, `aspect-ratio: 5 / 7`, Georgia serif, dark ink. So the section is drawn as a giant playing card: tall, white, serif heading, and the cream `.muted` text is almost invisible on it. Only this one place uses `card` for a panel (checked with grep).

**A. Use the panel style.** Change the class to `panel record-row`. It then gets the same see-through dark background, thin line border, 14px radius, padding and cream text as the other panels and the Past games rows. No new colours.

**B. Head row like a game row.** One line: line icon `bot` (gold), "AI recordings" (same weight and size as the winner names in the rows above), and on the right a small `.count` pill with the number of games (hidden when 0). Under it one muted small line: size and "Last saved or shared: …" joined with " · ", or the empty text.

**C. Empty state, one short line.** "None yet. Turn on Record games for AI tuning in Sound." Muted, small. No buttons shown (as now).

**D. Buttons in one row.** Share (gold, `share` icon), Save to phone (secondary), Delete (secondary, red only when armed, as now). Uses `.action-row`, so the landscape rail stacks them as it already does. Restore line and notes stay as they are, muted small.

**E. Space.** `margin-top: 16px` on `.record-row` so it sits apart from the list, not squashed against the last game row. Nothing else on the Past games screen changes.

**F. Checks.** `npm run check`, `npm test`, `testbed/run_checks.py --since origin/main`. No arena (no card-choice change). Screenshots of Past games at phone portrait, phone landscape and iPad, with 0 recordings and with some. Version 3.10.1.

**Phone checklist (9bi.G):**
1. Past games with no recordings: the box is dark like the game rows, one short line, no white.
2. With recordings: count pill, size line, three buttons in one row; text all readable.
3. Share, Save to phone, Delete, Restore all still work as before.
4. Phone landscape and iPad: nothing cut off, buttons stack on the left-rail layout.

**Built 2026-12-04 (Haiku, 3.10.1).** Test build https://claude.ai/artifact/GiqMadxgAcWPfzFz3Kv2VQ (Share and Save cannot download in the artifact viewer; test them on the live app). Checks as in F; `record_check.py` 26 of 26. Phone checklist 9bi.G open. Pushed to main 2026-12-04.
