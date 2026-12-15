# Animation concepts (user, 2026-12-15; plan `CODE.md` 9bw)

The approved concepts, kept as the source Haiku ports from. Nothing here is in the app build.

- `splash.src.html`: the opening (fade in, fan, slap, burst, logo, slide into the menu). Shared drawing code (`logoSprite`, `cardSprite`, `slap`, `puff`, `star`, `spikes`, `comet`) and the six-style table `T`.
- `moments.head.html` + `moments.tail.js`: normal card, slap (full and short), joker (full and short), Ultimate Round, winner, last place. Each is one function of time in `SC`; lengths are in `MO`.
- `menus.js`: menu pages, sheets, sliding tab highlight, style wipe, card sweep into a game, shuffle and deal. On the concept page it was laid over the built 4.5.0 app by replacing `#app.replaceChildren`, and it caught the Start game tap; the real build does this in the app's own code (`CODE.md` 9bw.K to 9bw.N). `/*LOGOS*/` stood for the six logo pictures. The on-screen New / Slow / Off bar is for the concept only.
- `build_splash.py`, `build_moments.py`: how the two pages were put together. Their paths are from the chat workspace, so they are for reference only.
- `fonts/bangers-subset.woff2`: Bangers (OFL, Google Fonts), only the letters the Classic SLAP!, HA!, HAHAHA! and PATHETIC!!! need.

Playable: opening https://claude.ai/artifact/WMi1DXYEQtxaZcNH6pMRur, moments https://claude.ai/artifact/17yArHmxcVCAyzAkHibntC, menus and the deal https://claude.ai/artifact/U2EKkYFoE5pQsvXJkaveJb
