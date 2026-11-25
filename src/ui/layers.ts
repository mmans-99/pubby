/**
 * 3.3.2 (CODE.md 9ay.A): one place that knows which pop-ups were on screen at the last redraw.
 *
 * Every redraw rebuilds the page (app.ts paint). A pop-up that is still on screen must not play its
 * entrance again, or it flashes. `layer(key, node)` marks the node with its key; if the same key was
 * drawn at the previous paint, the node gets the `seen` class, which turns its animations off.
 *
 * paint() calls beginLayers() before it builds the page and endLayers() after it has put the page on screen.
 * Every pop-up goes through layer() (tests/ui/layers.test.ts checks the list of keys), and popupStack in
 * game.ts draws the in-game pop-ups on every stage, so a stage change cannot drop one.
 */

let shownLast = new Set<string>();
let shownNow = new Set<string>();

/** Start of a paint: collect the keys drawn in this paint. */
export function beginLayers(): void {
  shownNow = new Set<string>();
}

/** End of a paint: these keys are what the next paint compares against. */
export function endLayers(): void {
  shownLast = shownNow;
}

/**
 * Mark a pop-up node with its key. Returns the node unchanged (null stays null), so a builder can be wrapped:
 * `layer('take-status', takeStatus(s, me))`.
 */
export function layer(key: string, node: HTMLElement | null, sig = ''): HTMLElement | null {
  if (!node) return null;
  node.dataset['layer'] = key;
  node.dataset['sig'] = sig;
  if (shownLast.has(key)) node.classList.add('seen');
  shownNow.add(key);
  return node;
}

/** For tests: is this key drawn at the last paint? */
export function layerWasShown(key: string): boolean {
  return shownLast.has(key);
}

/** For tests: forget every pop-up (a fresh start). */
export function resetLayers(): void {
  shownLast = new Set<string>();
  shownNow = new Set<string>();
}
