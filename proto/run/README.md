# Pubby Run — single-player roguelite (branch `roguelite` only)

A separate direction from the main game (user 2026-12-15). `main` is not to be touched by it; its pushes go to this branch.

## What is here

- `index.html`: the built test page of prototype 0.1, saved on 2026-12-30 from its private test link (https://claude.ai/artifact/EXtyHrhCFYVEZkju146SiT). Open it in a browser to play.

## What is missing

The TypeScript source and the written plan (`PROJECT.md` 14, `CODE.md` 9bv) were never committed, and are not in this repo. The page's script is minified, so further work means rewriting the source (the rules can be read from the page).

## Decided (user 2026-12-15)

- 1 against 1 battles, each side with its own deck; first prototype is a mini run of 3 fights.
- Hand of 8, topped up from your own deck.
- A higher last card just loses (no waste pick-up).
- Damage = cards left in your hand and deck.

## Open

- High cards need a job (low cards almost always win).
- What losing by a higher last card should cost (0 health now).
- Enemy balance.
