# Playing card briefs, one per table style (2026-12-12)

For making card art (backs, J/Q/K, joker) in each style. Colours are the ones the app uses now (`src/ui/styles.css`, and `new-styles.css` here for the two new styles). Cards today are drawn in code; using pictures instead would need its own plan.

**For every style:** card shape 5 wide by 7 tall (for example 500 × 700 px), rounded corners, PNG. Keep the top-left and bottom-right corners clear for the rank and suit: on a phone a card in the hand is about 50 px wide, so a busy picture behind the index won't read. Hearts and diamonds in the style's red, spades and clubs in its black. Nothing copied from a real deck, brand or game.

| Style | Feel | Card face | Black / red ink | Rank font | Court cards (J, Q, K) | Back | Joker |
|---|---|---|---|---|---|---|---|
| **Classic** (Fireside Piano) | The original Pubby: a friendly green card table at home | Warm white `#fbf8f1`, faint grey edge | `#1d1d1b` / `#d0312d` | Georgia (classic serif) | Framed panel in pale gold (`#fff5d8` to `#f4dfa6`) with a crown and the letter | Deep red (`#b71c1c` to `#7f0000`) with white diagonal stripes and a cream border `#fbf6e9` | Gold star, red ink |
| **Modern pub** (Rock) | A good pub: dark wood, leather, brass, bottle-green felt | Cream `#fbf6ea`, no border | `#1b1916` / `#b8322c` | Fraunces, heavy, a soft old-style serif | Brass crown, a thin brass line, a big italic Fraunces letter, the suit under it | Bottle green `#1d4a36` with a fine brass diamond lattice (`#d4a85a`), cream border, a "P" in a brass circle | Brass star `#d4a85a`, ink "JOKER" |
| **Clean modern** (Synth) | Calm and modern: dark teal, one warm amber | Pure white `#ffffff` | `#111619` / `#e5484d` (red text `#cf3a40`) | Bricolage Grotesque, extra bold, oversized | Amber crown, a thin amber line, a bold letter, the suit; no pictures | Amber `#ffb547` with fine dark diagonal lines, a dark "p" in a circle | Amber star |
| **Speakeasy** (Fireside Piano) | 1920s Art Deco: black lacquer, thin gold lines, sunbursts | Ivory `#f6efdc` with a fine gold edge `#b8923c` | `#121212` / `#9e2a2b` (garnet) | Limelight (Deco display) | A gold letter on a black tile with a gold edge, Deco fans or stepped lines around it | Black `#121212` with a gold sunburst from the centre, gold edge `#b8923c` | Gold star on ivory |
| **Neon 80s** (80s) | Synthwave night: deep indigo, hot-pink neon, cyan glow, a sunset over a grid | Soft white `#fdf8ff` | `#1a1033` (indigo) / `#e0245e` (red text `#c81d52`) | Righteous (rounded retro) | A pink crown, a pink line, a bold letter; could carry a chrome or neon-tube look in pink `#ff4fa8` and cyan `#3ee6ff` | Indigo `#1a0d38`, a hot-pink sun with cyan horizontal scan lines across it, cyan border `#3ee6ff` | Pink star, perhaps with a cyan glow |
| **Warehouse** (Techno) | A techno night in a concrete warehouse: charcoal, laser cyan, strobe | Off-white `#f4f4f2`, sharper corners | `#0f1012` / `#e3262f` (red text `#c81e27`) | Archivo Black (heavy, industrial) | A cyan crown, a cyan line, a heavy letter; stencil or spray-paint feel welcome | Near-black `#0f1012` with thin vertical laser-cyan lines `#19d3ff`, cyan border | Cyan star on off-white |

## Prompt starter (image generator)

*A playing card [back / king of hearts / joker] for a card game, flat vector illustration, [style feel from the table], card face [colour], ink [colours], [court or back description]. Portrait 5:7, rounded corners, clean edges, no text except the rank and suit in the corners, no logos, no watermark.*
