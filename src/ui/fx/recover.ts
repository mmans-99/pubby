/**
 * 5.2.0 fix (CODE.md 9bw.U.3, user 2026-12-16): the menu logo could vanish after the app had been in the background.
 * Android and Chrome can throw away a page's canvas pictures while it is hidden or when the graphics process restarts.
 * The text comes back; a canvas comes back blank (contextlost, then contextrestored). The logo is one kept canvas per
 * style, and the sprites it is painted from are canvases too, so all of them are blank.
 *
 * This checks the logo when a canvas is restored and when the page is shown again (now, and again after 400 ms).
 * If the logo's picture has gone, it drops every picture kept on a canvas and redraws the page: the menu gets a new
 * logo canvas, which paints once its pictures have loaded. Nothing happens when the logo is fine, and at most one
 * rebuild happens per second. Not while the splash runs.
 */

import { theme as currentTheme, type Theme } from '../theme.ts';
import { update } from '../store.ts';
import { dropLogoArts, existingLogoArt, hasPainted } from './logo.ts';
import { dropSprites, spritesFor } from './sprites.ts';
import { dropBigWords } from './bigplay.ts';

/** The time of the last rebuild (ms), so a run of events rebuilds at most once a second. */
let lastRebuild = 0;
const REBUILD_GAP_MS = 1000;
const RECHECK_MS = 400;

/** Whether a canvas's 2d context reports that it was lost. */
function isLost(c: HTMLCanvasElement): boolean {
  const g = c.getContext('2d') as (CanvasRenderingContext2D & { isContextLost?: () => boolean }) | null;
  return g?.isContextLost?.() === true;
}

/**
 * True when a canvas has at least one painted pixel (alpha only). A canvas the browser will not read (a picture from
 * another origin, e.g. a page opened from a file) is taken as painted: its check cannot tell, so nothing is rebuilt.
 */
function hasPixels(c: HTMLCanvasElement): boolean {
  const g = c.getContext('2d');
  if (!g || !c.width || !c.height) return false;
  let d: Uint8ClampedArray;
  try {
    d = g.getImageData(0, 0, c.width, c.height).data;
  } catch {
    return true;
  }
  for (let i = 3; i < d.length; i += 4) if (d[i] !== 0) return true;
  return false;
}

/**
 * Whether the style's pictures have gone blank. The logo canvas is checked when it is on the page; off the home
 * screen it has no size, so one kept card picture stands in for it.
 */
export function picturesGone(theme: Theme): boolean {
  const c = existingLogoArt(theme);
  if (c && c.isConnected && c.width && c.height) {
    if (isLost(c)) return true;
    return hasPainted(c) && !hasPixels(c);
  }
  const card = spritesFor(theme)?.cards?.A;
  if (!card || !card.width || !card.height) return false;
  return isLost(card) || !hasPixels(card);
}

/** Drops the pictures kept on canvases, and redraws the page so the menu gets new ones. */
function rebuild(): void {
  dropSprites();
  dropLogoArts();
  dropBigWords();
  update({});
}

/** Checks the logo now, and rebuilds the pictures if they have gone. */
function check(): void {
  if (document.documentElement.hasAttribute('data-splash')) return;
  if (Date.now() - lastRebuild < REBUILD_GAP_MS) return;
  if (!picturesGone(currentTheme())) return;
  lastRebuild = Date.now();
  rebuild();
}

/** Checks now, and again after 400 ms (the pictures can come back a moment after the page does). */
function checkSoon(): void {
  check();
  window.setTimeout(check, RECHECK_MS);
}

/** Sets up the recovery once, at start (main.ts). */
export function initRecover(): void {
  // A restored canvas (the logo or the stage) has been blanked: check the logo.
  document.addEventListener('contextrestored', (e) => {
    if (e.target instanceof HTMLCanvasElement) checkSoon();
  }, true);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) checkSoon(); });
  window.addEventListener('pageshow', () => checkSoon());
}
