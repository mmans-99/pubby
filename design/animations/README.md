# Animation concepts (user, 2026-12-15; plan `CODE.md` 9bw)

The approved concepts, kept as the source Haiku ports from. Nothing here is in the app build.

- `splash.src.html`: the opening (fade in, fan, slap, burst, logo, slide into the menu). Shared drawing code (`logoSprite`, `cardSprite`, `slap`, `puff`, `star`, `spikes`, `comet`) and the six-style table `T`.
- `moments.head.html` + `moments.tail.js`: normal card, slap (full and short), joker (full and short), Ultimate Round, winner, last place. Each is one function of time in `SC`; lengths are in `MO`.
- `build_splash.py`, `build_moments.py`: how the two pages were put together. Their paths are from the chat workspace, so they are for reference only.
- `fonts/bangers-subset.woff2`: Bangers (OFL, Google Fonts), only the letters the Classic SLAP!, HA!, HAHAHA! and PATHETIC!!! need.

Playable: opening https://claude.ai/artifact/WMi1DXYEQtxaZcNH6pMRur, moments https://claude.ai/artifact/17yArHmxcVCAyzAkHibntC
