/**
 * 9bw.A (5.0.0): the pictures and sprites the scenes draw with, per table style.
 *
 * A style's logo (once its font is loaded) and its five pictures (spades-14, hearts-13, joker, clubs-2, back:
 * cardPicturePath) are turned into sprites once. The cache holds one style at a time: switching style drops the
 * other styles' sprites (9bw.A). The logo and the pictures arrive separately, and listeners are told each time,
 * so the menu logo can draw the word alone until its pictures are ready (9bw.B). Nothing waits on the network
 * for a scene: a picture that cannot load leaves its card out (the splash then shows the menu, 9bw.C).
 */

import { cardPicturePath, cardPictureName } from '../cardfiles.ts';
import type { Theme } from '../theme.ts';
import { cardSprite, logoSprite, type LogoSprite } from './draw.ts';
import { FX_STYLES, SCENE_CARDS, styleFonts, type SceneCard } from './styles.ts';

export interface StyleSprites {
  readonly theme: Theme;
  /** The raised logo, or null until its font has loaded (or if it cannot load). */
  logo: LogoSprite | null;
  /** The five cards by scene name, or null until every picture has loaded (or if one cannot). */
  cards: Readonly<Record<SceneCard, HTMLCanvasElement>> | null;
}

let state: StyleSprites | null = null;
let loading: Promise<StyleSprites> | null = null;
const listeners = new Set<() => void>();

function notify(): void {
  for (const cb of [...listeners]) cb();
}

/** The sprites of a style, or null when that style is not the one loaded. */
export function spritesFor(theme: Theme): StyleSprites | null {
  return state && state.theme === theme ? state : null;
}

/** Calls cb whenever a logo or picture arrives. Returns the way to stop listening. */
export function onSprites(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/**
 * Loads the style's logo and pictures (once). Resolves when both have been tried: the result says which arrived.
 * Switching to another style drops the old style's sprites at once.
 */
export function loadSprites(theme: Theme): Promise<StyleSprites> {
  const have = spritesFor(theme);
  if (have && have.logo && have.cards) return Promise.resolve(have);
  if (!have) {
    state = { theme, logo: null, cards: null };
    loading = null;
    notify();
  }
  if (loading) return loading;
  const s = state!;
  const style = FX_STYLES[theme];
  const logoDone = Promise.all(styleFonts(theme).map((f) => document.fonts.load(`400 90px "${f}"`, 'Pubby SLAP!')))
    .then((faces) => {
      // A bundled font that cannot load resolves to no faces: the word cannot be drawn in it.
      if (faces.every((f) => f.length > 0) && state === s) {
        s.logo = logoSprite(style.logo);
        notify();
      }
    })
    .catch(() => undefined);
  const picsDone = Promise.all(Object.entries(SCENE_CARDS).map(([key, name]) => loadPicture(theme, name).then((img) => [key, img] as const)))
    .then((pics) => {
      if (state !== s || pics.some(([, img]) => img === null)) return;
      const cards = {} as Record<SceneCard, HTMLCanvasElement>;
      for (const [key, img] of pics) cards[key as SceneCard] = cardSprite(img!, style.r);
      s.cards = cards;
      notify();
    })
    .catch(() => undefined);
  loading = Promise.all([logoDone, picsDone]).then(() => {
    if (loading) loading = null;
    return s;
  });
  return loading;
}

function loadPicture(theme: Theme, name: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      // decode() makes the picture ready to draw at once; a failure counts as not loaded.
      img.decode().then(() => resolve(img), () => resolve(null));
    };
    img.onerror = () => resolve(null);
    img.src = cardPicturePath(theme, name);
  });
}

/** Forgets every picture kept on a canvas (the style's sprites and the faces). Safe in the app: listeners stay. */
export function dropSprites(): void {
  state = null;
  loading = null;
  faces.clear();
  facePending.clear();
  facesTheme = null;
}

/** For tests: forget the cache. */
export function resetSprites(): void {
  dropSprites();
}

// 9bw.F/G (5.1.0): the trick's own cards can be any card, so the scenes ask for faces by card id. One style at a
// time, as the logo and the five pictures above.
const faces = new Map<string, HTMLCanvasElement>();
const facePending = new Set<string>();
let facesTheme: Theme | null = null;

/**
 * The face of one card (its id, e.g. "hearts-5", "joker-1", or "back"), or null until its picture has loaded.
 * Never waits: a scene draws the drawn back while a face is null (9bw.F, 9bw.G).
 */
export function faceFor(theme: Theme, id: string): HTMLCanvasElement | null {
  if (facesTheme !== theme) {
    faces.clear();
    facePending.clear();
    facesTheme = theme;
  }
  const have = faces.get(id);
  if (have) return have;
  const name = id === 'back' ? 'back' : cardPictureName(id);
  if (!facePending.has(id)) {
    facePending.add(id);
    void loadPicture(theme, name).then((img) => {
      facePending.delete(id);
      if (img && facesTheme === theme) faces.set(id, cardSprite(img, FX_STYLES[theme].r));
    });
  }
  return null;
}
