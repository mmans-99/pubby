# Music and table styles (mock-ups, 2026-12-12)

- `index.html`: the four music sets paired with the table styles, every screen per style, and the colour check. Published: https://claude.ai/artifact/Xca2GPswQt9gunvZhCM4JP
- `loop-board.html`: the loop sound board (published: https://claude.ai/artifact/KoKur9KhswxC3yNmUpKt3c).
- `new-styles.css`: the `--t-*` values for the two proposed styles (Neon 80s `neon`, Warehouse `warehouse`) and the proposed `--t-danger-ink` for every style. Same variable names as `src/ui/styles.css`, so they can be copied in as `html[data-theme="…"]` blocks.
- `loops.json`: the chosen loop times per set and part (`startAt`, `loopStart`, `loopEnd` in seconds, `gainDb` to even out loudness).

Both pages load their music from `themes/<Set>/<part>.mp3` next to them. The MP3s are on branch `theme-music-assets` (`src/audio/themes/`); copy that folder here as `themes/` and serve the folder (`npx serve design/music-styles`) to hear them locally.
