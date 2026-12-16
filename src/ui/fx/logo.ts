/**
 * 9bw.B (5.0.0): the menu logo. The home screen shows the finished logo block: the A♠, K♥ and joker pictures of
 * the style above the raised word "Pubby", drawn on one canvas (.logo-art).
 *
 * One canvas per style is kept and put back on every redraw, so the menu never flickers. The block is drawn in
 * BLOCK_W × BLOCK_H units and scaled to the canvas. The splash lands on the same canvas, so its last frame and the
 * menu are the same picture. Until the pictures are ready the word is drawn alone; the canvas is redrawn when
 * they arrive and whenever its size changes.
 */

import { FX_STYLES } from './styles.ts';
import type { Theme } from '../theme.ts';
import { theme as currentTheme } from '../theme.ts';
import { BLOCK_H, BLOCK_W, drawCard, type LogoSprite } from './draw.ts';
import { loadSprites, onSprites, spritesFor, type StyleSprites } from './sprites.ts';

/** The block's origin sits this many units below the box centre, so the top card edge stays inside the box. */
/** Centres the drawn block in the box (its middle is 18 units below the origin). Was 3 for the 320 x 196 box. */
export const BLOCK_DY = -18;

const arts = new Map<Theme, HTMLCanvasElement>();
let resizer: ResizeObserver | null = null;
/** The logo canvases that have been drawn with pictures (recover.ts: a blank one that was drawn is gone). */
const painted = new WeakSet<HTMLCanvasElement>();

/** True when this logo canvas has been drawn with pictures before. */
export function hasPainted(c: HTMLCanvasElement): boolean {
  return painted.has(c);
}

/** 5.2.0 (9bw.U.3): forget every logo canvas; the next logoArtElement() makes new ones (recover.ts). */
export function dropLogoArts(): void {
  arts.clear();
  resizer?.disconnect();
}

/** The logo canvas for a style: made once, then the same element each time. */
export function logoArtElement(t: Theme = currentTheme()): HTMLCanvasElement {
  let c = arts.get(t);
  if (!c) {
    c = document.createElement('canvas');
    c.className = 'logo-art';
    c.dataset['theme'] = t;
    // 9bw.B: the logo's font, for the theme checks (the logo is a picture, not text).
    c.dataset['font'] = FX_STYLES[t].logo.f;
    c.setAttribute('aria-hidden', 'true');
    arts.set(t, c);
    watch(c);
    void loadSprites(t).then(() => paintLogo(c!));
  } else if (!ready(t)) {
    // 5.0.1 fix (user 2026-12-15: the logo vanished after changing style a few times): only one style's pictures are
    // kept, so a style shown again must load them again. The canvas is repainted when they arrive (onSprites).
    void loadSprites(t);
  }
  return c;
}

/** True when this style's word and cards are loaded. */
function ready(t: Theme): boolean {
  const s = spritesFor(t);
  return !!s && !!s.logo && !!s.cards;
}

/** The logo canvas already made for a style, or null (the style wipe copies its picture). */
export function existingLogoArt(t: Theme): HTMLCanvasElement | null {
  return arts.get(t) ?? null;
}

let listening = false;

/** Redraws every logo canvas when a picture or the logo arrives, and each canvas when its size changes. */
function watch(c: HTMLCanvasElement): void {
  if (!listening) {
    listening = true;
    onSprites(() => {
      for (const a of arts.values()) paintLogo(a);
    });
  }
  if (typeof ResizeObserver !== 'undefined') {
    resizer ??= new ResizeObserver((entries) => {
      for (const e of entries) paintLogo(e.target as HTMLCanvasElement);
    });
    resizer.observe(c);
  }
}

/** Draws the finished logo block at rest on the canvas, at its own size, scaled to fit. */
export function paintLogo(c: HTMLCanvasElement): void {
  const rect = c.getBoundingClientRect();
  const cw = rect.width;
  const ch = rect.height;
  if (!cw || !ch) return;
  const t = (c.dataset['theme'] ?? '') as Theme;
  const sprites = spritesFor(t);
  // Another style's pictures are loaded: keep the picture already on this canvas rather than wiping it,
  // and load this style's again if it is the one showing.
  if (!sprites || (!sprites.logo && !sprites.cards)) {
    if (t === currentTheme()) void loadSprites(t);
    return;
  }
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  c.width = Math.round(cw * dpr);
  c.height = Math.round(ch * dpr);
  const g = c.getContext('2d');
  if (!g) return;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, c.width, c.height);
  const k = Math.min(cw / BLOCK_W, ch / BLOCK_H);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.translate(cw / 2, ch / 2);
  g.scale(k, k);
  g.translate(0, BLOCK_DY);
  drawBlockAtRest(g, sprites);
  painted.add(c);
}

/**
 * The finished block at rest, in block units (the origin is the block's drawn origin): three cards above the
 * word. With no pictures yet, the word alone; with no logo either, nothing.
 */
export function drawBlockAtRest(g: CanvasRenderingContext2D, s: StyleSprites | null): void {
  if (!s) return;
  if (s.cards) {
    drawCard(g, s.cards.A, -56, -31, -0.24, 0.74);
    drawCard(g, s.cards.J, 56, -31, 0.24, 0.74);
    drawCard(g, s.cards.K, 0, -41, 0, 0.74);
  }
  if (s.logo) drawWord(g, s.logo, 1, 1);
}

/** The raised word under the cards: the logo's own 50-unit drop, then its scale and alpha. */
export function drawWord(g: CanvasRenderingContext2D, L: LogoSprite, scale: number, alpha: number): void {
  g.save();
  g.translate(0, 50);
  g.scale(scale, scale);
  g.globalAlpha = alpha;
  g.drawImage(L.c, -L.w / 2, -L.h / 2, L.w, L.h);
  g.restore();
}
