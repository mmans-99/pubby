/**
 * 9bw.H (5.2.0, CODE.md 9bw.S): starts and ends the big scenes (bigmoments.ts) on the stage canvas, and holds the
 * page side of them: the word pictures (cached per style), the card faces (asked for early, never waited on), the
 * taps on the Ultimate Round and winner scenes, and the colour drain for last place (a DOM layer, because a canvas
 * composite cannot change the page behind it).
 *
 * Nothing here decides when a scene plays: game.ts does that (absorb and afterRender), with bigAllowed().
 */

import type { Theme } from '../theme.ts';
import { logoSprite, type LogoSprite } from './draw.ts';
import { styleFonts, type LogoRecipe } from './styles.ts';
import { faceFor } from './sprites.ts';
import { BIG_CARD_IDS, bigGeo, hahaScene, lastScene, type BigGeo, type BigOpts, type HahaOpts, type LastOpts, type WordPic, ultScene, winScene } from './bigmoments.ts';
import * as stage from './stage.ts';
import { motionOn } from './ghost.ts';
import { hostIsSkipping, instantSkipping, skipping } from '../../ai/fastforward.ts';

/** The drain's fade out (ms), the same as the last place scene's fade (bigmoments LAST_FADE). */
const DRAIN_OUT_MS = 250;

/** Whether the big scenes may play now (9bw.S item 3). Never under reduced motion, a Skip or a host's skip; never under automated checks unless ?fx=1. */
export function bigAllowed(): boolean {
  if (!motionOn() || skipping() || instantSkipping() || hostIsSkipping()) return false;
  if (navigator.webdriver === true && !/[?&]fx=1(&|$)/.test(location.search)) return false;
  return true;
}

/**
 * 9bw.V item 5 (5.2.1): whether the last-place and winner scenes may play. Only reduced motion and the automated-check
 * rule stop them: a Skip (or a host's skip) does not, so Skip to the end of a round shows the new last place.
 */
export function sceneAllowed(): boolean {
  if (!motionOn()) return false;
  if (navigator.webdriver === true && !/[?&]fx=1(&|$)/.test(location.search)) return false;
  return true;
}

/** The stage's geometry now. */
export function currentGeo(): BigGeo {
  return bigGeo(window.innerWidth, window.innerHeight);
}

// ---------------------------------------------------------------------------
// Pictures and words
// ---------------------------------------------------------------------------

let wordTheme: Theme | null = null;
const words = new Map<string, LogoSprite>();

/**
 * Asks for the fonts and the card pictures a big scene uses. Never waits: a picture that has not arrived is drawn as
 * the back, and a word whose font has not loaded is skipped until it has.
 */
export function preloadBig(theme: Theme): void {
  for (const f of styleFonts(theme)) void document.fonts.load(`400 90px "${f}"`, 'Pubby SLAP! Ultimate Round');
  for (const id of BIG_CARD_IDS) faceFor(theme, id);
}

/** The font of a recipe is ready (a word drawn before this is drawn in the fallback, so it waits). */
function fontReady(recipe: LogoRecipe): boolean {
  return document.fonts.check(`${recipe.w} 90px "${recipe.f}"`, 'Pubby');
}

/**
 * A word's picture in a style's recipe, cached once its font is ready. Null while the font is not ready (the scene
 * then leaves the word out for that frame, and the font's arrival redraws the page).
 */
export function wordPic(theme: Theme, recipe: LogoRecipe, max: number, cw?: number): WordPic | null {
  if (wordTheme !== theme) { words.clear(); wordTheme = theme; }
  const key = `${JSON.stringify(recipe)}|${max}|${cw ?? 420}`;
  const have = words.get(key);
  if (have) return have;
  if (!fontReady(recipe)) {
    void document.fonts.load(`${recipe.w} 90px "${recipe.f}"`, recipe.t).then(() => undefined, () => undefined);
    return null;
  }
  const made = logoSprite(recipe, { max, cw, q: 3 });
  words.set(key, made);
  return made;
}

/** The options every big scene is drawn with, for this theme and the stage's size. */
export function bigOpts(theme: Theme): BigOpts {
  return {
    theme,
    geo: currentGeo(),
    font: getComputedStyle(document.documentElement).getPropertyValue('--t-font-body') || 'sans-serif',
    face: (id) => faceFor(theme, id),
    word: (recipe, max, cw) => wordPic(theme, recipe, max, cw),
  };
}

// ---------------------------------------------------------------------------
// Taps and the drain
// ---------------------------------------------------------------------------

let tapEnd: (() => void) | null = null;

/** The stage canvas takes taps while `on`, so a tap ends a scene and does not reach the page under it (9bw.S item 6). */
function tapsOn(end: () => void): void {
  const el = stage.stageCanvas();
  el.classList.add('taps');
  const onClick = (): void => { stage.finish(); };
  el.addEventListener('click', onClick, { once: true });
  tapEnd = () => { el.removeEventListener('click', onClick); el.classList.remove('taps'); end(); };
}

function tapsOff(): void {
  const f = tapEnd;
  tapEnd = null;
  f?.();
}

let drain: HTMLElement | null = null;

/** The page goes grey (last place): one fixed layer, under the stage and the pop-ups. Not where the blend mode is unknown. */
function drainIn(): void {
  if (drain || typeof CSS === 'undefined' || !CSS.supports('mix-blend-mode', 'saturation')) return;
  drain = document.createElement('div');
  drain.className = 'fx-drain';
  document.body.append(drain);
  requestAnimationFrame(() => drain?.classList.add('on'));
}

/** The drain fades back to the page and is removed (250 ms). Safe to call more than once. */
export function drainOut(): void {
  const d = drain;
  if (!d) return;
  drain = null;
  d.classList.remove('on');
  d.classList.add('out');
  window.setTimeout(() => d.remove(), DRAIN_OUT_MS);
}

// ---------------------------------------------------------------------------
// Starting the scenes
// ---------------------------------------------------------------------------

/** Forgets the word pictures (recover.ts: they were drawn on a canvas that may have gone blank). */
export function dropBigWords(): void {
  words.clear();
  wordTheme = null;
}

/** The Ultimate Round intro. A tap ends it. `onEnd` runs once, however it ends (a tap, the end, a resize, hidden). */
export function playUlt(theme: Theme, onEnd: () => void): void {
  const scene = ultScene(bigOpts(theme));
  tapsOn(() => undefined);
  void stage.play({ ...scene, end: () => { tapsOff(); onEnd(); } });
}

/** The winner. `onEnd` runs once when it ends (after its fade, or at a tap). */
export function playWin(theme: Theme, names: readonly string[], youWin: boolean, onEnd: () => void): void {
  const scene = winScene({ ...bigOpts(theme), names, youWin });
  tapsOn(() => undefined);
  void stage.play({ ...scene, end: () => { tapsOff(); onEnd(); } });
}

/**
 * Last place: `name` is the loser's name (9bw.X item 2). `isOpen` says whether the pop-up is still on screen: the scene holds until it is not, then fades (and the
 * drain goes back). `onEnd(open)` runs once: `open` is true when the scene ended while the pop-up was still up (phone
 * turned, app hidden), so the pop-up can show as the plain boxed one.
 */
export function playLast(theme: Theme, name: string, isOpen: () => boolean, onEnd: (open: boolean) => void, test?: { hold: number }): void {
  drainIn();
  const open0 = test ? (): boolean => false : isOpen;
  const wrapped = (): boolean => {
    const open = open0();
    if (!open) drainOut();
    return open;
  };
  const opts: LastOpts = { ...bigOpts(theme), name, isOpen: wrapped, hold: test?.hold };
  const scene = lastScene(opts);
  void stage.play({
    ...scene,
    end: () => {
      const open = isOpen();
      drainOut();
      onEnd(open);
    },
  });
}

/**
 * 9bw.Y item 2 (5.2.3): the HAHAHA! scene. No drain (the page keeps its colour). `isOpen` says whether the pop-up is still
 * on screen: the scene holds until it is not, then fades. `onEnd(open)` runs once, as for last place.
 */
export function playHaha(theme: Theme, isOpen: () => boolean, onEnd: (open: boolean) => void,
  o: { sheetOpen?: boolean; hold?: number; test?: boolean } = {}): void {
  // 9bw.Y item 3 (5.2.3): the canvas is 'over' (z 34, above the sheets at 30, under the pop-ups at 35) while it plays.
  const el = stage.stageCanvas();
  el.classList.add('over');
  const opts: HahaOpts = { ...bigOpts(theme), isOpen: o.test ? undefined : isOpen, hold: o.hold, dim: o.sheetOpen ? 0.86 : 0.78 };
  const scene = hahaScene(opts);
  void stage.play({
    ...scene,
    end: () => {
      el.classList.remove('over');
      const open = isOpen();
      onEnd(open);
    },
  });
}

/** True while a big scene is on the stage. */
export function bigActive(): boolean {
  return stage.active();
}

/**
 * Ends the big scene that is on the stage now (its end runs). 9bx.5 (5.3.0), 9bx.G.3 (5.3.1): not the opening
 * (a kept scene): game.ts calls this on every redraw, and a redraw is not the end of the opening.
 */
export function finishBig(): void {
  if (stage.kept()) return;
  stage.finish();
}
