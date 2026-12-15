/**
 * 9bw.A (5.0.0): the table of per-style drawing values for the opening, the menu logo and the other scenes.
 * Copied from design/animations/splash.src.html (the `T` table, the approved concept). The one change: the
 * Classic slap word uses Bangers (the concept's placeholder name "Slap" is replaced, 9bw.A).
 *
 * Pure data, no DOM: tests/ui/fx-styles.test.ts checks that every style has every field and that every logo
 * reads "Pubby" (9bw answers, 2026-12-15).
 */

import type { Theme } from '../theme.ts';

export interface LogoRecipe {
  /** The word. Always "Pubby" (capital P only, no full stop, no underscore: user 2026-12-15 12:41). */
  readonly t: string;
  /** Font family, bundled in the page (build.mjs). */
  readonly f: string;
  /** Font weight. */
  readonly w: number;
  /** Font size before the fit to 292 units. */
  readonly s: number;
  /** Letter spacing in units. */
  readonly ls: number;
  /** Top to bottom colour stops of the face. */
  readonly face: readonly string[];
  /** Lit top edge colour. */
  readonly hi: string;
  /** Shaded lower edge colour. */
  readonly lo: string;
  /** Side layers: from the top of the side to its bottom. */
  readonly side: readonly string[];
  /** Outline colour. */
  readonly rim: string;
  /** Depth of the stacked side, in units. */
  readonly d: number;
  /** Optional outer line (Speakeasy). */
  readonly line?: string;
  /** Optional glow colour (Neon 80s). */
  readonly glow?: string;
}

export interface SlapStyle {
  /** Font family of the SLAP! word. */
  readonly f: string;
  readonly w: number;
  readonly s: number;
  /** Outer colour of the burst outline. */
  readonly out: string;
  /** Colour of the burst's edge. */
  readonly edge: string;
  /** Burst gradient, centre to edge. */
  readonly in: readonly string[];
  /** Word gradient, top to bottom. */
  readonly txt: readonly string[];
  /** Word stroke colour. */
  readonly st: string;
}

export interface FxStyle {
  readonly name: string;
  /** Page colours (background gradient stops). */
  readonly bg: readonly string[];
  /** Glow colour as "r,g,b". */
  readonly glow: string;
  /** Card corner radius as a fraction of the card width. */
  readonly r: number;
  /** Comet colour, RGB. */
  readonly comet: readonly [number, number, number];
  readonly slap: SlapStyle;
  readonly logo: LogoRecipe;
}

export const FX_STYLES: Readonly<Record<Theme, FxStyle>> = {
  classic: {
    name: 'Classic',
    bg: ['#1a4f20', '#133d18', '#0c2b10'],
    glow: '52,140,62',
    r: 0.07,
    comet: [255, 190, 70],
    slap: { f: 'Bangers', w: 400, s: 104, out: '#1d1d1b', edge: '#ffb300', in: ['#fffbd0', '#ffeb3b', '#ffd21f'], txt: ['#ff5a4d', '#e53935', '#b71c1c'], st: '#1d1d1b' },
    logo: { t: 'Pubby', f: 'Alfa Slab One', w: 400, s: 92, ls: 1, face: ['#fff3b8', '#f7cf5c', '#eeb02f', '#c97f14'], hi: '#fffbe6', lo: '#8f5208', side: ['#a31717', '#5c0909'], rim: '#2a0c04', d: 11 },
  },
  pub: {
    name: 'Modern pub',
    bg: ['#241d16', '#14110e', '#0c0a08'],
    glow: '96,66,36',
    r: 0.07,
    comet: [230, 180, 95],
    slap: { f: 'Alfa Slab One', w: 400, s: 78, out: '#14110e', edge: '#8f2420', in: ['#e0675e', '#c43a33', '#b8322c'], txt: ['#ffffff', '#fbf6ea', '#e6d5b0'], st: '#14110e' },
    logo: { t: 'Pubby', f: 'Fraunces', w: 900, s: 100, ls: 1, face: ['#fbe6b4', '#e0b667', '#c08f40', '#8d6224'], hi: '#fff6da', lo: '#5f3d10', side: ['#2c6b4f', '#0f2d20'], rim: '#070503', d: 10 },
  },
  modern: {
    name: 'Clean modern',
    bg: ['#142023', '#0c1214', '#080c0e'],
    glow: '30,105,100',
    r: 0.1,
    comet: [255, 181, 71],
    slap: { f: 'Bricolage Grotesque', w: 800, s: 88, out: '#0c1214', edge: '#b32f34', in: ['#ff8b8d', '#f05a5f', '#e5484d'], txt: ['#ffffff', '#ffffff', '#ffe9d0'], st: '#0c1214' },
    logo: { t: 'Pubby', f: 'Bricolage Grotesque', w: 800, s: 104, ls: -3, face: ['#ffffff', '#ffffff', '#eef3f2', '#cfdad8'], hi: '#ffffff', lo: '#a9b8b6', side: ['#ffb547', '#b86f0c'], rim: '#080c0e', d: 9 },
  },
  deco: {
    name: 'Speakeasy',
    bg: ['#171614', '#0b0b0c', '#060606'],
    glow: '110,88,36',
    r: 0.07,
    comet: [240, 205, 110],
    slap: { f: 'Limelight', w: 400, s: 82, out: '#d8b65c', edge: '#121212', in: ['#3a3018', '#1c180e', '#121212'], txt: ['#fff3c8', '#d8b65c', '#a37e2c'], st: '#0b0b0c' },
    logo: { t: 'Pubby', f: 'Limelight', w: 400, s: 104, ls: 3, face: ['#fff6d2', '#ecd080', '#cfa544', '#8f6a1e'], hi: '#fffdf0', lo: '#5e4310', side: ['#6b5420', '#221a08'], rim: '#000000', d: 9, line: '#d8b65c' },
  },
  neon: {
    name: 'Neon 80s',
    bg: ['#1c0f3a', '#160b2e', '#2a0f45'],
    glow: '150,40,150',
    r: 0.08,
    comet: [255, 120, 200],
    slap: { f: 'Righteous', w: 400, s: 88, out: '#3ee6ff', edge: '#7d0f52', in: ['#ff8fd0', '#e0479a', '#c2187a'], txt: ['#ffffff', '#ffffff', '#bff6ff'], st: '#160b2e' },
    logo: { t: 'Pubby', f: 'Righteous', w: 400, s: 104, ls: 2, face: ['#ffe3f3', '#ff8fcb', '#ff4fa8', '#c81a86'], hi: '#ffffff', lo: '#8a0b62', side: ['#3ee6ff', '#1465a8'], rim: '#0d0620', d: 9, glow: '#ff4fa8' },
  },
  warehouse: {
    name: 'Warehouse',
    bg: ['#1b1d1f', '#111213', '#0a0a0b'],
    glow: '30,90,105',
    r: 0.06,
    comet: [90, 220, 255],
    slap: { f: 'Archivo Black', w: 400, s: 78, out: '#0a0a0a', edge: '#8f1219', in: ['#ff6a70', '#e0323a', '#d81f28'], txt: ['#ffffff', '#ffffff', '#dfe3e6'], st: '#0a0a0a' },
    logo: { t: 'Pubby', f: 'Archivo Black', w: 400, s: 92, ls: -1, face: ['#ffffff', '#d9dde0', '#9aa1a7', '#e3e6e8'], hi: '#ffffff', lo: '#5a6065', side: ['#19d3ff', '#075a73'], rim: '#050506', d: 9 },
  },
};

/** The five pictures a scene uses, by the name the scenes give them (A, K, J, C, B). */
export const SCENE_CARDS = { A: 'spades-14', K: 'hearts-13', J: 'joker', C: 'clubs-2', B: 'back' } as const;
export type SceneCard = keyof typeof SCENE_CARDS;

/** Every font a style draws with (the page loads them all, build.mjs). */
export function styleFonts(t: Theme): string[] {
  const s = FX_STYLES[t];
  return [s.logo.f, s.slap.f];
}
