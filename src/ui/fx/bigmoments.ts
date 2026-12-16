/**
 * 9bw.H (5.2.0, CODE.md 9bw.S): the Ultimate Round intro, the winner and last place, drawn on the stage canvas.
 *
 * Ported from design/animations/moments.tail.js (SC.ult, SC.win, SC.last, confetti, tumble, drawWord and the crown):
 * the drawing code, numbers and timings are the concept's. Changes from the concept, all in the plan (9bw.S):
 * no floor, seats or hand (the real page is behind the canvas); win and last dim to 0.82 over 0.35 s; last place
 * draws no plate (the pop-up has the words; 9bw.X: the name and IS PATHETIC!!! are the scene's words); colour drain is a DOM
 * layer (bigplay.ts), not a canvas composite.
 *
 * Pure: a scene is a function of time and a plain data object (the picture and word lookups are passed in), so
 * tests/ui/fx-big.test.ts runs them on a fake context. The page-level starting and ending is in bigplay.ts.
 */

import { FX_STYLES, type LogoRecipe } from './styles.ts';
import type { Theme } from '../theme.ts';
import { TAU, back, cl, drawCard, mix, out, rnd, seg } from './draw.ts';
import { dimAll, drawBack, haWord, plate, rays, ring, shake } from './moments.ts';
import type { Scene } from './stage.ts';

/** The concept's card names (its KEYS) and the scene picture ids they stand for. */
const ID = {
  A: 'spades-14', K: 'hearts-13', J: 'joker', C: 'clubs-2', B: 'back',
  h5: 'hearts-5', h9: 'hearts-9', s10: 'spades-10', d7: 'diamonds-7', c8: 'clubs-8', sQ: 'spades-12',
} as const;
type CardKey = keyof typeof ID;

/** The pictures the big scenes use, asked for early (bigplay.ts preloadBig). */
export const BIG_CARD_IDS: readonly string[] = Object.values(ID);

/** Lengths (s): the Ultimate Round intro, the winner (3.9 s and a 300 ms fade), last place (its hold, then a 250 ms fade). */
export const ULT_S = 3.1;
export const WIN_END = 3.9;
export const WIN_S = 4.2;
export const LAST_HOLD = 2.3;
export const LAST_FADE = 0.25;
/** 9bw.Y item 2 (5.2.3): the HAHAHA! scene holds at 2.6 s until its pop-up has closed, then fades (250 ms). */
export const HAHA_HOLD = 2.6;

/** The name on the winner's plate is cut after this many letters (9bw.H). */
export const NAME_LETTERS = 14;

/** The page geometry of a big scene, in units (u = CSS px per unit). The concept's size(), with the plan's cy. */
export interface BigGeo {
  readonly u: number;
  readonly vw: number;
  readonly vh: number;
  readonly cx: number;
  readonly cy: number;
}

/** The stage's size in CSS pixels → the scene's units. */
export function bigGeo(W: number, H: number): BigGeo {
  const u = Math.min(W / 390, H / 610);
  const vw = W / u;
  const vh = H / u;
  return { u, vw, vh, cx: vw / 2, cy: 12 + (vh - 166) * 0.47 };
}

/** A word's picture, drawn centred on its point. */
export interface WordPic {
  readonly c: CanvasImageSource;
  readonly w: number;
  readonly h: number;
}

/** What a scene needs from the page: the card faces (null: draw the back), and the word pictures. */
export interface BigOpts {
  readonly theme: Theme;
  readonly geo: BigGeo;
  /** The body font, for the plates. */
  readonly font: string;
  readonly face: (id: string) => CanvasImageSource | null;
  readonly word: (recipe: LogoRecipe, max: number, cw?: number) => WordPic | null;
}

export interface WinOpts extends BigOpts {
  readonly names: readonly string[];
  /** This phone's player is the one winner. */
  readonly youWin: boolean;
}

export interface LastOpts extends BigOpts {
  /** The loser's name (the last one in the round end's order). Cut like the winner's name (9bw.X item 2). */
  readonly name: string;
  /** True while the pop-up is still on screen: the scene holds at LAST_HOLD until it is not. Absent: no hold. */
  readonly isOpen?: () => boolean;
  /** Where the fade starts (scene seconds). Default LAST_HOLD; the test button uses 3.2 (9bw.X item 4: no plate). */
  readonly hold?: number;
}

export interface HahaOpts extends BigOpts {
  /** True while the HAHAHA! pop-up is still on screen: the scene holds at HAHA_HOLD until it is not. */
  readonly isOpen?: () => boolean;
  /** Where the fade starts (scene seconds). Default HAHA_HOLD. */
  readonly hold?: number;
  /** The dim over the page: 0.78, or 0.86 with a sheet open (9bw.Y item 3, 5.2.3). */
  readonly dim?: number;
}

// ---------------------------------------------------------------------------
// Wording (pure)
// ---------------------------------------------------------------------------

/** The name as the winner's word: cut after NAME_LETTERS letters with "…". */
export function cutName(name: string): string {
  const letters = Array.from(name);
  return letters.length > NAME_LETTERS ? `${letters.slice(0, NAME_LETTERS).join('')}…` : name;
}

/**
 * The winner's words (9bw.H). One winner: their name and "wins the game!"; on their own phone "You" and "win the game!".
 * More than one: "Draw!", and the names on the plate joined with "and".
 */
export function winWords(names: readonly string[], youWin: boolean): { word: string; line: string } {
  if (names.length > 1) return { word: 'Draw!', line: names.join(' and ') };
  const one = names[0] ?? '';
  return youWin ? { word: 'You', line: 'win the game!' } : { word: cutName(one), line: 'wins the game!' };
}

/** The pop-ups that take the last-place scene (9bw.S item 7), a pure test of the pop-up's fields. */
export interface LastCandidate {
  readonly kind: string;
  readonly head?: string;
  readonly end?: { readonly shared?: unknown; readonly winner?: unknown };
}

/**
 * True when a pop-up can have its scene: a round end with a head word, not "Both out on jokers", not a Skip, allowed, and
 * no sheet open. 9bw.Y item 2 (5.2.3): the HAHAHA! pop-up (kind haha) takes its own scene under the same rules.
 */
export function lastAllowed(p: LastCandidate, allowed: boolean, sheetOpen: boolean): boolean {
  if (!allowed) return false;
  // 9bw.Y item 3 (5.2.3): HAHAHA! plays over an open sheet (Stats, Watch...), never as the old box.
  if (p.kind === 'haha') return true;
  if (sheetOpen || p.kind !== 'roundEnd') return false;
  // 9bw.V item 4 (5.2.1): a round-ending slap (head slap) takes last place too.
  if (p.head !== 'over' && p.head !== 'pathetic' && p.head !== 'haha' && p.head !== 'slap') return false;
  // 9bw.V item 5 (5.2.1): a Skip's winner (set on the pop-up) does not stop last place.
  return !p.end?.shared;
}

// ---------------------------------------------------------------------------
// Drawing helpers (the concept's)
// ---------------------------------------------------------------------------

/** A card by its scene key, at a place; a missing picture draws the back. */
function card(o: BigOpts, g: CanvasRenderingContext2D, k: CardKey, x: number, y: number, r: number, s: number, a = 1, flip = 1): void {
  if (a <= 0) return;
  const img = o.face(ID[k]);
  if (img) drawCard(g, img, x, y, r, s, a, flip);
  else drawBack(g, o.theme, x, y, r, s, a, flip);
}

/** The concept's tumble: a card turning in depth; it shows its back when turned away (f < 0). */
function tumble(o: BigOpts, g: CanvasRenderingContext2D, k: CardKey, x: number, y: number, r: number, s: number, f: number, a = 1): void {
  card(o, g, f < 0 ? 'B' : k, x, y, r, s, a, Math.max(0.06, Math.abs(f)));
}

/** A word's picture at (x, y), scaled z, turned r, alpha a (the concept's drawWord). */
function drawWord(g: CanvasRenderingContext2D, pic: WordPic, x: number, y: number, z: number, r = 0, a = 1): void {
  if (a <= 0 || z <= 0) return;
  g.save();
  g.globalAlpha *= a;
  g.translate(x, y);
  g.rotate(r);
  g.scale(z, z);
  g.drawImage(pic.c, -pic.w / 2, -pic.h / 2, pic.w, pic.h);
  g.restore();
}

/** The word in the style's logo recipe, with its own text and size. */
function recipeFor(S: (typeof FX_STYLES)[Theme], text: string, s?: number): LogoRecipe {
  return { ...S.logo, t: text, ...(s === undefined ? {} : { s }) };
}

/** The concept's confetti: pieces falling from the top, fading with `fade`. t is the confetti's own clock. */
function confetti(g: CanvasRenderingContext2D, t: number, n: number, fade: number, vw: number, vh: number, theme: Theme): void {
  const S = FX_STYLES[theme];
  const cs = [S.logo.face[1]!, S.logo.side[0]!, '#fbf6e9', `rgb(${S.comet.join(',')})`];
  for (let i = 0; i < n; i++) {
    const d = rnd(i) * 1.5;
    const a = t - d;
    if (a < 0) continue;
    const x = rnd(i + 50) * vw + Math.sin(a * 3 + i) * 16;
    const y = -20 + a * (230 + 190 * rnd(i + 90));
    if (y > vh + 20) continue;
    g.save();
    g.globalAlpha = fade;
    g.translate(x, y);
    g.rotate(a * 4 + i);
    g.scale(1, Math.cos(a * 9 + i));
    g.fillStyle = cs[i % 4]!;
    g.fillRect(-5, -3, 10, 6);
    g.restore();
  }
}

/** The concept's crown, in the logo's colours (rim, side, face, lit edge). */
function crown(g: CanvasRenderingContext2D, L: LogoRecipe): void {
  const cr = (dy: number): void => {
    g.beginPath();
    [[-46, 22], [-54, -22], [-27, 0], [0, -36], [27, 0], [54, -22], [46, 22]].forEach(([x, y]) => g.lineTo(x!, y! + dy));
    g.closePath();
  };
  g.lineJoin = 'round';
  g.lineWidth = 9;
  g.strokeStyle = L.rim;
  for (let i = 6; i >= 0; i -= 2) { cr(i); g.stroke(); }
  g.fillStyle = L.side[0]!;
  for (let i = 6; i > 0; i--) { cr(i); g.fill(); }
  const f = g.createLinearGradient(0, -36, 0, 24);
  f.addColorStop(0, L.face[0]!);
  f.addColorStop(0.5, L.face[1]!);
  f.addColorStop(1, L.face[3]!);
  g.fillStyle = f;
  cr(0);
  g.fill();
  g.strokeStyle = L.hi;
  g.lineWidth = 1.5;
  g.stroke();
  for (const [x, y] of [[-54, -24], [0, -39], [54, -24]] as const) {
    g.fillStyle = L.rim;
    g.beginPath();
    g.arc(x, y, 8.5, 0, TAU);
    g.fill();
    g.fillStyle = L.side[0]!;
    g.beginPath();
    g.arc(x, y, 5.5, 0, TAU);
    g.fill();
  }
}

// ---------------------------------------------------------------------------
// The scenes
// ---------------------------------------------------------------------------

/** The Ultimate Round intro (SC.ult, 3.1 s): the beam, the two words drop in, the cards orbit, and a flash. */
export function ultScene(o: BigOpts): Scene {
  const { u, vw, cx, cy } = o.geo;
  const S = FX_STYLES[o.theme];
  const A = 0.75;
  const B = 1.1;
  const X = 2.45;
  const N = 10;
  return {
    length: ULT_S,
    draw(g, t) {
      g.save();
      g.scale(u, u);
      shake(g, t, [[A, 0.8], [B, 1]]);
      const on = seg(t, 0.05, 0.5) * (1 - seg(t, X + 0.05, 3));
      dimAll(g, 0.8 * on);
      if (on > 0) {
        const sw = mix(-0.5, 0, out(seg(t, 0.2, 0.85)));
        const al = seg(t, 0.15, 0.4) * (1 - seg(t, X, X + 0.35));
        g.save();
        g.translate(cx, -60);
        g.rotate(sw);
        const L = cy + 60 + 90;
        const q = g.createLinearGradient(0, 0, 0, L);
        q.addColorStop(0, `rgba(${S.comet.join(',')},${0.5 * al})`);
        q.addColorStop(1, `rgba(${S.comet.join(',')},${0.1 * al})`);
        g.fillStyle = q;
        g.beginPath();
        g.moveTo(-18, 0);
        g.lineTo(18, 0);
        g.lineTo(190, L);
        g.lineTo(-190, L);
        g.closePath();
        g.fill();
        g.save();
        g.translate(0, L);
        g.scale(1, 0.28);
        const e = g.createRadialGradient(0, 0, 0, 0, 0, 200);
        e.addColorStop(0, `rgba(${S.comet.join(',')},${0.5 * al})`);
        e.addColorStop(1, `rgba(${S.comet.join(',')},0)`);
        g.fillStyle = e;
        g.beginPath();
        g.arc(0, 0, 200, 0, TAU);
        g.fill();
        g.restore();
        g.restore();
      }
      const oa = seg(t, 0.5, 0.95);
      const oo = seg(t, X, X + 0.4);
      const orb = (front: boolean): void => {
        if (!oa || oo >= 1) return;
        const ks: CardKey[] = ['K', 'J', 'A', 'sQ'];
        for (let i = 0; i < N; i++) {
          const a = (i / N) * TAU + t * 1.5;
          const z = Math.sin(a);
          if (z > 0 !== front) continue;
          const R = mix(60, Math.min(168, vw * 0.43), out(oa)) + oo ** 2 * 500;
          tumble(o, g, ks[i % 4]!, cx + Math.cos(a) * R, cy + 26 + z * R * (front ? 0.62 : 0.5), Math.cos(a) * 0.3,
            mix(0.36, 0.56, (z + 1) / 2), Math.cos(a * 1 + t * 2 + i), seg(oa, 0, 0.3) * mix(0.6, 1, (z + 1) / 2));
        }
      };
      orb(false);
      const drop = (text: string, max: number, h: number, y: number, d: number): void => {
        const q = seg(t, h - 0.2, h);
        const e = q ** 2.5;
        const sq = t >= h ? Math.exp(-(t - h) * 9) : 0;
        const ex = seg(t, X, X + 0.3);
        if (!q || ex >= 1) return;
        const pic = o.word(recipeFor(S, text), max);
        if (pic) drawWord(g, pic, cx + d * ex ** 2 * 600, cy + y, mix(3.2, 1, e) * (1 + 0.06 * sq), d * 0.02, seg(q, 0, 0.4));
      };
      drop('Ultimate', 310, A, -42, -1);
      drop('Round', 240, B, 44, 1);
      orb(true);
      const b = seg(t, A, A + 0.34);
      if (b > 0 && b < 1) {
        g.save();
        g.globalAlpha = 1 - b ** 2;
        g.lineJoin = 'miter';
        for (const [x0, d] of [[-110, 1], [120, -1]] as const) {
          g.beginPath();
          ([[0, -cy - 40], [18, -210], [-12, -165], [14, -120], [-8, -82]] as const).forEach(([x, y]) => g.lineTo(cx + x0 + x * d, cy + y));
          g.strokeStyle = `rgba(${S.comet.join(',')},.55)`;
          g.lineWidth = 14;
          g.stroke();
          g.strokeStyle = '#fff';
          g.lineWidth = 4;
          g.stroke();
        }
        g.restore();
      }
      ring(g, cx, cy, seg(t, B, B + 0.45), 280, S.comet);
      const p = seg(t, B, B + 0.6);
      if (p > 0 && p < 1) {
        for (let i = 0; i < 26; i++) {
          const a = rnd(i) * TAU;
          const d = mix(60, 120 + 190 * rnd(i + 3), out(p));
          g.fillStyle = `rgba(${S.comet.join(',')},${1 - p})`;
          g.beginPath();
          g.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.7 + 40 * p * p, 3.4 * (1 - p) + 0.5, 0, TAU);
          g.fill();
        }
      }
      g.restore();
    },
  };
}

/** The winner (SC.win, 3.9 s, then a 300 ms fade): rays, cards falling, confetti, the name, the crown, the plate. */
export function winScene(o: WinOpts): Scene {
  const { u, vw, vh, cx, cy } = o.geo;
  const S = FX_STYLES[o.theme];
  const { word, line } = winWords(o.names, o.youWin);
  const N = 0.75;
  const CR = 1.28;
  const ks: CardKey[] = ['B', 'K', 'B', 's10', 'B', 'J', 'sQ', 'B', 'd7', 'h9', 'B', 'c8'];
  const first: CardKey[] = ['A', 's10', 'sQ', 'd7', 'c8', 'C'];
  return {
    length: WIN_S,
    draw(g, t) {
      g.save();
      g.scale(u, u);
      g.globalAlpha *= 1 - seg(t, WIN_END, WIN_S);
      shake(g, t, [[0.18, 0.4], [N + 0.22, 0.6], [CR, 0.35]]);
      dimAll(g, 0.82 * seg(t, 0, 0.35));
      g.save();
      g.translate(cx, cy);
      rays(g, Math.max(vw, vh) * 0.62, t * 0.35, 0.42 * seg(t, 0.5, 1), S.comet, 14);
      g.restore();
      for (let i = 0; i < 30; i++) {
        const d = 0.18 + (i < 6 ? 0 : (i - 5) * 0.032);
        const a = t - d;
        if (a < 0) continue;
        const sx = (rnd(i + 7) - 0.5) * 720 * Math.min(1.5, vw / 420);
        const vy = -(820 + 420 * rnd(i + 3)) * Math.sqrt(vh / 640);
        const x = cx + sx * a * 0.8;
        const y = vh - 76 + vy * a + 760 * a * a;
        if (y > vh + 90 && a > 0.5) continue;
        const k = i < 6 ? first[i]! : ks[i % 12]!;
        tumble(o, g, k, x, y, (rnd(i) - 0.5) * 9 * a, mix(0.8, 0.66, cl(a)), Math.cos(a * (5 + 5 * rnd(i + 12))));
      }
      confetti(g, t - 0.55, 90, 1 - seg(t, 3.3, 3.9), vw, vh, o.theme);
      const q = seg(t, N, N + 0.4);
      if (q) {
        const pic = o.word(recipeFor(S, word, S.logo.s * 1.15), 270);
        if (pic) drawWord(g, pic, cx, cy + 6, mix(0.1, 1.12, back(q, 2.2)));
      }
      const c = seg(t, CR - 0.3, CR);
      if (c) {
        const bounce = t > CR ? Math.abs(Math.sin((t - CR) * 13)) * Math.exp(-(t - CR) * 6) * 18 : 0;
        const y = mix(-160, cy - 74, c * c) - bounce;
        g.save();
        g.translate(cx, y);
        g.rotate(mix(-0.5, -0.05, out(c)));
        crown(g, S.logo);
        g.restore();
      }
      plate(g, o.font, line, cx, cy + 84, seg(t, 1.4, 1.5), mix(0.6, 1, back(seg(t, 1.4, 1.65))), 20, 340);
      g.restore();
    },
  };
}

/** The red stamp recipe of last place (9bw.S item 7; 9bw.X item 2): the style's face, edge and depth, in a given font and size. */
function redRecipe(S: (typeof FX_STYLES)[Theme], text: string, f: string, w: number, s: number): LogoRecipe {
  return {
    t: text, f, w, s, ls: 0,
    face: ['#ff8a80', '#e53935', '#c62828', '#8e1414'], hi: '#ffd9d4', lo: '#4a0808',
    side: ['#3a3a3a', '#0c0c0c'], rim: '#fbf6e9', d: S.logo.d,
  };
}

/**
 * One stamp of last place (the concept's): the word drops in over 0.22 s, bounces at its landing (dust), and turns
 * from -0.25 to its final turn `rot` (9bw.X item 2: the same move for the name and for IS PATHETIC!!!).
 */
function stampWord(g: CanvasRenderingContext2D, o: BigOpts, t: number, at: number, recipe: LogoRecipe, max: number, cw: number | undefined, cx: number, y: number, rot: number, mul = 1): void {
  const q = seg(t, at - 0.22, at);
  if (!q) return;
  const e = q ** 2.5;
  const sq = t >= at ? Math.exp(-(t - at) * 9) : 0;
  const pic = o.word(recipe, max, cw);
  if (!pic) return;
  if (t >= at) {
    const p = seg(t, at, at + 0.5);
    if (p < 1) {
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * TAU;
        const k = out(p);
        g.fillStyle = `rgba(225,225,225,${0.5 * (1 - p)})`;
        g.beginPath();
        g.arc(cx + Math.cos(a) * (120 + 80 * k), y + 4 + Math.sin(a) * (44 + 50 * k), (10 + 12 * rnd(i)) * (1 - p * 0.4), 0, TAU);
        g.fill();
      }
    }
  }
  drawWord(g, pic, cx, y, mix(3.4, 1, e) * (1 - 0.05 * sq) * mul, rot + mix(-0.25, 0, e), seg(q, 0, 0.5));
}

/**
 * Last place (SC.last, 2.3 s hold, then a 250 ms fade), 9bw.X items 2 and 4 (5.2.2): the table drains (the DOM layer,
 * bigplay.ts), the cards rain, the loser's name stamps in at 0.85 s (logo font, cut like the winner's name), and
 * "IS PATHETIC!!!" (slap font) stamps under it at 1.15 s. No plate. With `isOpen`, the scene holds at LAST_HOLD while
 * its pop-up is on screen.
 */
export function lastScene(o: LastOpts): Scene {
  const { u, vw, vh, cx, cy } = o.geo;
  const S = FX_STYLES[o.theme];
  const NT = 0.85;
  const ST = 1.15;
  const hold = o.hold ?? LAST_HOLD;
  const ks: CardKey[] = ['B', 's10', 'B', 'C', 'd7', 'B', 'h5', 'c8', 'B', 'J', 'h9', 'B'];
  const nameRecipe = redRecipe(S, cutName(o.name), S.logo.f, S.logo.w, S.logo.s);
  const wordRecipe = redRecipe(S, 'IS PATHETIC!!!', S.slap.f, S.slap.w, 74);
  return {
    length: hold + LAST_FADE,
    hold: o.isOpen ? { at: hold, until: () => !o.isOpen!() } : undefined,
    draw(g, t) {
      g.save();
      g.scale(u, u);
      g.globalAlpha *= 1 - seg(t, hold, hold + LAST_FADE);
      shake(g, t, [[NT, 0.6], [ST, 1]]);
      dimAll(g, 0.82 * seg(t, 0, 0.35));
      for (let i = 0; i < 34; i++) {
        const d = 0.1 + i * 0.036;
        const a = t - d;
        if (a < 0) continue;
        const x = cx + (rnd(i + 31) - 0.5) * Math.min(vw - 50, 470);
        const fl = vh - 34 - rnd(i + 5) * 70 - (i / 34) * 70 * (1 - Math.abs(x - cx) / 260);
        const T = 0.62;
        const q = a / T;
        const r1 = (rnd(i + 2) - 0.5) * 2.6;
        const k = ks[i % 12]!;
        if (q < 1) tumble(o, g, k, x, mix(-90, fl, q * q), r1 + (1 - q) * 4, 0.66, Math.cos((1 - q) * 7 * (rnd(i + 9) + 0.4)));
        else {
          const l = a - T;
          card(o, g, k, x, fl - Math.abs(Math.sin(l * 14)) * 13 * Math.exp(-l * 9), r1, 0.66);
        }
      }
      stampWord(g, o, t, NT, nameRecipe, 300, undefined, cx, cy - 64, -0.06);
      stampWord(g, o, t, ST, wordRecipe, 340, 480, cx, cy + 18, -0.06);
      g.restore();
    },
  };
}

/**
 * 9bw.Y item 2 (5.2.3): after it lands a laughing word bobs, up and down by 7 units at 5 Hz (the words 0.1 s apart),
 * 4% bigger at the top, and the bob dies down to 2 units by 2.2 s. Returns the vertical offset and the scale factor.
 */
function laugh(t: number, at: number, i: number): { dy: number; k: number } {
  if (t < at) return { dy: 0, k: 1 };
  const amp = mix(7, 2, seg(t, at, 2.2));
  const s = Math.sin((t - at - 0.1 * i) * TAU * 5);
  return { dy: -amp * s, k: 1 + 0.04 * ((s + 1) / 2) * ((amp - 2) / 5) };
}

/**
 * HAHAHA! (9bw.Y item 2, 5.2.3): the pop-up for a higher last card played in the last two. Dim 0.78 over 0.3 s (no colour
 * drain), the comet rays behind everything, three HA! words stamped in the slap font in the style's logo recipe, two
 * jokers rising from the bottom corners and rocking against each other, and small HA!s floating up from them. It holds
 * at HAHA_HOLD while its pop-up is on screen, then fades (LAST_FADE).
 */
export function hahaScene(o: HahaOpts): Scene {
  const { u, vw, vh, cx, cy } = o.geo;
  const S = FX_STYLES[o.theme];
  const hold = o.hold ?? HAHA_HOLD;
  const dim = o.dim ?? 0.78;
  // 9bw.Z (5.2.3): the jokers sit at cy + 214 (at most vh - 70). Two rows of HA, then HA! on top (drawn last).
  const yJoker = Math.min(cy + 214, vh - 70);
  const words = [
    { text: 'HA', at: 0.25, x: -84, y: -94, size: 112, max: 146, rot: -0.10, shake: 0.5, ring: 110 },
    { text: 'HA', at: 0.5, x: 84, y: -102, size: 112, max: 146, rot: 0.08, shake: 0.5, ring: 110 },
    { text: 'HA!', at: 0.75, x: 0, y: 8, size: 136, max: 236, rot: -0.04, shake: 0.9, ring: 150 },
  ] as const;
  const recipe = (text: string, size: number): LogoRecipe => ({ ...S.logo, t: text, f: S.slap.f, w: S.slap.w, s: size });
  return {
    length: hold + LAST_FADE,
    hold: o.isOpen ? { at: hold, until: () => !o.isOpen!() } : undefined,
    draw(g, t) {
      g.save();
      g.scale(u, u);
      g.globalAlpha *= 1 - seg(t, hold, hold + LAST_FADE);
      shake(g, t, words.map((w) => [w.at, w.shake] as const));
      dimAll(g, dim * seg(t, 0, 0.3));
      g.save();
      g.translate(cx, cy);
      rays(g, Math.max(vw, vh) * 0.62, t * 0.2, 0.28, S.comet, 14);
      g.restore();
      // The jokers: from the bottom corners at 0.35 s and 0.45 s, a spring up, then rocking and hopping.
      for (const side of [-1, 1] as const) {
        const d = side < 0 ? 0.35 : 0.45;
        const q = seg(t, d, d + 0.4);
        const a = seg(t, d, d + 0.15);
        if (!q || a <= 0) continue;
        const x = cx + side * 108;
        const y = mix(vh + 90, yJoker, back(q, 2)) - 8 * Math.abs(Math.sin(TAU * 2 * (t - d))) * q;
        const rock = -side * 0.22 * Math.sin(TAU * 4 * (t - d));
        card(o, g, 'J', x, y, rock, 0.95, a);
      }
      // The HA!s: from beside each joker's outer top corner (40 units further out) every 0.35 s from 0.9 s, rising and drifting outwards for 0.8 s.
      for (const side of [-1, 1] as const) {
        for (let k = 0; 0.9 + 0.35 * k <= hold; k++) {
          const a = t - (0.9 + 0.35 * k);
          if (a < 0 || a > 0.8) continue;
          const x = cx + side * (148 + 60 * a);
          const y = yJoker - 70 - 90 * a;
          const size = 26 + 12 * rnd(k * 2 + (side > 0 ? 1 : 0));
          haWord(g, S, x, y, side * 0.25 * a, 1, 1 - a / 0.8, size);
        }
      }
      // The words (9bw.Z): each stamps at its time, keeps laughing, and gets its ring. No shared scale-down.
      words.forEach((w, i) => {
        const b = laugh(t, w.at, i);
        const x = cx + w.x;
        const y = cy + w.y + b.dy;
        if (t >= w.at) ring(g, x, y, seg(t, w.at, w.at + 0.45), w.ring, S.comet);
        stampWord(g, o, t, w.at, recipe(w.text, w.size), w.max, undefined, x, y, w.rot, b.k);
      });
      g.restore();
    },
  };
}
