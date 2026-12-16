/**
 * 9bw.P.6 (5.1.1): a test-only hook for testbed/fx_check.py. It is built only into PUBBY_TEST builds
 * (PUBBY_TEST=1 npm run build), and it is active only with `?fx=1` in the address. It plays the slap and joker
 * scenes over the table on the page with a made-up trick. It changes no game state, and no scene it plays is part
 * of a real trick (trickAnim stays null).
 */

import { theme as currentTheme } from '../theme.ts';
import { cardGeo, playJoker, playSlap, SLAP_SCALE, SLAP_TIMES, type Geo, type Piece, type Place } from './moments.ts';
import { playHaha, playLast, playUlt, playWin } from './bigplay.ts';
import * as stage from './stage.ts';
import { FX_STYLES } from './styles.ts';

declare const __PUBBY_TEST__: boolean | undefined;

/** The drawn width and height of a card at scale 1, in scene units (moments.ts: 460 × 620 at CW / 400). */
const CARD_W = (460 * 104) / 400;
const CARD_H = (620 * 104) / 400;

/** The scene's own sizes for the slapping card (moments.ts SLAP_SCALE, 9bw.Q.3b: card size cs, centre -40 z). */
const SLAP_SIZE = {
  full: { s: SLAP_SCALE.full.cs, y: -40 * SLAP_SCALE.full.z },
  short: { s: SLAP_SCALE.short.cs, y: -40 * SLAP_SCALE.short.z },
} as const;

/** Where the felt is on the page, and the scene's geometry for it. */
function feltGeo(): { geo: Geo; felt: DOMRect } | null {
  const felt = document.querySelector<HTMLElement>('.round-table');
  if (!felt) return null;
  const card = document.querySelector<HTMLElement>('.round-table .trick-play')?.getBoundingClientRect();
  const cardW = card && card.width > 0 ? card.width : 50;
  const r = felt.getBoundingClientRect();
  return { geo: cardGeo(r, cardW), felt: r };
}

/** A made-up trick of three cards in play order: the slapping card (the last) is of the given suit. */
function madeTrick(suit: string): Piece[] {
  return [
    { id: 'hearts-5', x: -60, y: -10, r: -0.1, s: 0.62 },
    { id: 'clubs-9', x: 60, y: -10, r: 0.08, s: 0.62 },
    { id: `${suit}-12`, x: 0, y: -40, r: 0, s: 0.62 },
  ];
}

/** The hand's place: below the felt's middle, in scene units. */
function handPlace(f: { geo: Geo; felt: DOMRect }): Place {
  return { x: 0, y: (f.felt.height * 0.4) / f.geo.k, r: 0, s: 0.82 };
}

/** The top seat's place: above the felt's middle, in scene units. */
function topPlace(f: { geo: Geo; felt: DOMRect }): { x: number; y: number } {
  return { x: 0, y: -(f.felt.height * 0.4) / f.geo.k };
}

function bodyFont(): string {
  return getComputedStyle(document.documentElement).getPropertyValue('--t-font-body') || 'sans-serif';
}

/**
 * Plays a slap with a made-up trick. Returns the slapping card's rectangle on the page (top-left corner first) and
 * the burst's colours (edge and inner), so the check can read the corner. `rate` slows the scene (the check seeks, then screenshots).
 */
function slap(suit: string, pace: 'full' | 'short', rate = 0.25): { card: { x: number; y: number; w: number; h: number }; burst: string[]; hit: number } | null {
  const f = feltGeo();
  if (!f) return null;
  const { geo } = f;
  const theme = currentTheme();
  const size = SLAP_SIZE[pace];
  const w = CARD_W * size.s * geo.k;
  const h = CARD_H * size.s * geo.k;
  playSlap({
    theme, pace, geo,
    trick: madeTrick(suit),
    from: { ...handPlace(f), seat: false },
    target: topPlace(f),
    plate: 'Ana slapped Ben',
    font: bodyFont(),
    onHit: () => undefined,
    onFly: () => undefined,
    onRock: () => undefined,
    onEnd: () => undefined,
  }, rate);
  return {
    card: { x: geo.cx - w / 2, y: geo.cy + size.y * geo.k - h / 2, w, h },
    burst: [FX_STYLES[theme].slap.edge, ...FX_STYLES[theme].slap.in],
    hit: SLAP_TIMES[pace].hit,
  };
}

/** Plays a joker from the hand to the top of the felt. */
function joker(pace: 'full' | 'short', rate = 0.25): boolean {
  const f = feltGeo();
  if (!f) return false;
  playJoker({
    theme: currentTheme(), pace, geo: f.geo,
    from: { ...handPlace(f), seat: false },
    target: { x: 0, y: -40, r: 0, s: 0.62 },
    onEnd: () => undefined,
  }, rate);
  return true;
}

/** Moves the running scene forward to t seconds from its start (never back). */
function seek(t: number): void {
  stage.seek(t);
}

/** True while a scene is on the stage. */
function active(): boolean {
  return stage.active();
}

/**
 * 9bw.S item 8 (5.2.0): the three test buttons in Settings (sound.ts, test builds only). Each plays its scene with
 * sample names and does nothing to the game. Last place holds 3.2 s, then fades (9bw.X item 4: the name Amy, no plate).
 */
export function playMoment(kind: 'ult' | 'win' | 'last' | 'haha'): void {
  const theme = currentTheme();
  if (kind === 'ult') playUlt(theme, () => undefined);
  else if (kind === 'win') playWin(theme, ['Asha'], false, () => undefined);
  else if (kind === 'haha') playHaha(theme, () => false, () => undefined, { hold: 2.6, test: true });
  else playLast(theme, 'Amy', () => false, () => undefined, { hold: 3.2 });
}

/** Installs window.__pubbyFx in a PUBBY_TEST build with `?fx=1`; does nothing otherwise. */
export function installFxTestHook(): void {
  if (typeof __PUBBY_TEST__ === 'undefined' || !__PUBBY_TEST__) return;
  if (!/[?&]fx=1(&|$)/.test(location.search)) return;
  (window as unknown as { __pubbyFx: unknown }).__pubbyFx = {
    slap, joker, seek, active,
    ult: () => playMoment('ult'),
    win: (names: string[], me: boolean) => playWin(currentTheme(), names, me, () => undefined),
    last: (name = 'Amy') => playLast(currentTheme(), name, () => false, () => undefined, { hold: 1.5 }),
    // 9bw.Y item 4 (5.2.3): the HAHAHA! scene. The line is not drawn by the scene (the pop-up has it), so it is accepted and unused.
    // sheet = true: dim 0.86, as with a sheet open.
    haha: (_line?: string, sheet?: boolean) => playHaha(currentTheme(), () => false, () => undefined, { hold: 2.6, test: true, sheetOpen: !!sheet }),
  };
}
