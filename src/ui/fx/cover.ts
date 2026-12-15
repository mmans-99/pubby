/**
 * 9bw.M (5.0.0): the card sweep. Rows of card backs slide in from alternate sides over the whole screen, hold, and
 * slide on out the other side (the concept's cover()).
 *
 * Used for:
 * - Single player, Start game and Carry on: the cover comes first; the game starts behind the full cover; the
 *   screen uncovers; the shuffle starts COVER_HOLD_MS after the uncover begins, when the cards are off the screen.
 * - A network game starting, and a game being left: the old screen is copied and covered (coverOld), then uncovered.
 *   A network start shuffles 900 ms after the cover (so every phone stays in step; see netplay.ts).
 *
 * A second tap while covering does nothing. A resize or a hidden page takes the cover away at once.
 */

import { an, copyOf, frames, ghost, motionOn } from './ghost.ts';

/** The shuffle starts this long after a single-player cover opens (the cards are off the screen then). */
export const COVER_HOLD_MS = 430;

let covered = false;
/** The layers a cover or a sweep has on screen, so a resize can take them away. */
const live = new Set<HTMLElement>();

/** True while a cover is on, or a sweep is running (a second start or leave waits). */
export function covering(): boolean {
  return covered;
}

/** The shuffle's hold after a single-player cover (0 with reduced motion: there is no cover to wait for). */
export function coverHold(): number {
  return motionOn() ? COVER_HOLD_MS : 0;
}

/**
 * The shuffle's hold on a network start: every phone starts its shuffle this long after its cover begins, so the
 * phones stay in step (9bw.M). 0 with reduced motion.
 */
export function netHold(): number {
  return motionOn() ? 900 : 0;
}

/**
 * Covers the screen. Resolves when the cover is full; the function it resolves to uncovers (and removes the layer).
 */
async function cover(): Promise<() => Promise<void>> {
  const G = ghost(false, 80);
  live.add(G);
  const W = window.innerWidth;
  const H = window.innerHeight;
  const w = Math.max(150, Math.min(W, H) * 0.5);
  const h = w * 1.4;
  const cols = Math.ceil(W / (w * 0.56)) + 2;
  const rows = Math.ceil(H / (h * 0.5)) + 1;
  const base = document.createElement('div');
  base.style.cssText = 'position:absolute;inset:0;background:var(--t-bg);opacity:0';
  G.append(base);
  const far = W + w * 1.4;
  const R: HTMLElement[] = [];
  for (let r = 0; r < rows; r++) {
    const row = document.createElement('div');
    row.style.cssText = `position:absolute;left:0;top:${r * h * 0.5 - h * 0.32}px;width:${W}px;height:${h}px;will-change:transform;transform:translateX(${r % 2 ? far : -far}px)`;
    for (let c = 0; c < cols; c++) {
      const e = document.createElement('div');
      e.className = 'fxcard flat';
      e.style.cssText = `--w:${w}px;left:${c * w * 0.56 - w * 0.5}px;top:0;transform:rotate(${((r * 7 + c * 5) % 7 - 3) * 2}deg)`;
      row.append(e);
    }
    G.append(row);
    R.push(row);
  }
  await frames(2);
  const go = R.map((e, i) =>
    an(e, [{ transform: `translateX(${i % 2 ? far : -far}px)` }, { transform: 'none' }], 340, {
      delay: i * 15,
      easing: 'cubic-bezier(.25,.7,.3,1)',
      fill: 'both',
    }),
  );
  an(base, [{ opacity: 0 }, { opacity: 1 }], 80, { delay: 260 + rows * 15, fill: 'both' });
  await Promise.all(go.map((x) => x.finished));
  return async () => {
    await frames(2);
    base.remove();
    const o = R.map((e, i) =>
      an(e, [{ transform: 'none' }, { transform: `translateX(${i % 2 ? -far : far}px)` }], 360, {
        delay: i * 14,
        easing: 'cubic-bezier(.4,0,.8,.75)',
        fill: 'both',
      }),
    );
    await Promise.all(o.map((x) => x.finished));
    live.delete(G);
    G.remove();
  };
}

/**
 * Covers the screen, runs `change` behind the full cover, then uncovers. With reduced motion, `change` runs at once.
 * A call while a cover is already on does nothing (the second tap, 9bw.M).
 */
export function coverAndChange(change: () => void): void {
  if (!motionOn()) {
    change();
    return;
  }
  if (covered) return;
  covered = true;
  void cover().then(async (open) => {
    try {
      change();
    } finally {
      covered = false;
      await open();
    }
  });
}

/**
 * Covers a copy of the old screen (a game starting over the network, or a game being left), then uncovers, so the
 * new screen is shown under it. The copy is taken now, while the old screen is still on the page.
 */
export function coverOld(old: HTMLElement): void {
  const g = ghost(true, 55);
  live.add(g);
  g.style.background = 'var(--t-bg-art),var(--t-bg)';
  copyOf(old, g);
  covered = true;
  void cover().then(async (open) => {
    g.remove();
    live.delete(g);
    covered = false;
    await open();
  });
}

/**
 * Takes the cover (and any copy) away at once: a resize or a hidden page (9bw.M.4). The new screen shows.
 */
export function cancelCover(): void {
  for (const el of live) el.remove();
  live.clear();
  covered = false;
}

/** Wires the cancel to a resize and to the page being hidden. Called once at start (main.ts via initFx). */
export function initCover(): void {
  window.addEventListener('resize', () => {
    if (live.size) cancelCover();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && live.size) cancelCover();
  });
}

/** For tests and checks: how many cover layers are on screen. */
export function coverLayers(): number {
  return live.size;
}
