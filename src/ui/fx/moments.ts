/**
 * 9bw.F, 9bw.G (5.1.0): the slap and joker scenes, drawn on the stage canvas over the real table.
 *
 * Ported from design/animations/moments.tail.js (SC.slap, SC.slap2, SC.joker, SC.joker2): the drawing code, the
 * numbers and the timings are the concept's. What is new: the cards are the real ones (their faces come from
 * sprites.ts, or a drawn back while a picture is loading), and the seats and the cards are where the page draws
 * them (their rectangles are passed in).
 *
 * Units: one unit is geo.k CSS pixels; the origin is the felt's centre (geo.cx, geo.cy, in pixels). A card drawn
 * at scale s is 119.6 × s units wide. A card on the felt is drawn at 0.62 (the concept's size), so
 * k = (its width in pixels) / (119.6 × 0.62).
 */

import type { Theme } from '../theme.ts';
import { FX_STYLES, type FxStyle, type SlapStyle } from './styles.ts';
import { faceFor } from './sprites.ts';
import { CW, TAU, back, drawCard, io, mix, out, seg, slapBurst, star } from './draw.ts';
import * as stage from './stage.ts';
import type { Scene } from './stage.ts';

/** The drawn width of a card at scale 1, in units. */
const CARD_W = (460 * CW) / 400;
/** The drawn height of a card at scale 1, in units. */
const CARD_H = (620 * CW) / 400;

/** Where something is: units from the felt's centre, its turn (radians) and its scale (a card on the felt is 0.62). */
export interface Place {
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly s: number;
}

/** A card on the felt: its place and its card id ("hearts-5", "joker", …). */
export interface Piece extends Place {
  readonly id: string;
}

/** The felt in pixels: its centre, and the size of one unit. */
export interface Geo {
  readonly cx: number;
  readonly cy: number;
  readonly k: number;
}

export interface SlapOpts {
  readonly theme: Theme;
  readonly pace: 'full' | 'short';
  readonly geo: Geo;
  /** The trick's cards in play order, at their places on the felt. The last one is the slapping card. */
  readonly trick: readonly Piece[];
  /** The slapping card's start: its hand (`seat` false), or the middle of the slapper's seat (`seat` true: it turns over). */
  readonly from: Place & { readonly seat: boolean };
  /** The slapped player's seat, in units. */
  readonly target: { readonly x: number; readonly y: number };
  /** Short only: the plate's words ("Ana slapped Ben"). */
  readonly plate: string;
  /** The body font, for the plate. */
  readonly font: string;
  /**
   * The scene holds at its last moment before the burst while this returns true: a full slap's pop-up is open, or
   * the round's last trick waits for its tap (9bw.Q.1). A short slap holds only when this is given.
   */
  readonly waitWhile?: () => boolean;
  readonly onHold?: () => void;
  readonly onHit: () => void;
  /** The cards start for the slapped seat. */
  readonly onFly: () => void;
  /** The last card has reached the seat: the seat rocks. */
  readonly onRock: () => void;
  readonly onEnd: () => void;
}

export interface JokerOpts {
  readonly theme: Theme;
  readonly pace: 'full' | 'short';
  readonly geo: Geo;
  /** The joker's start: the player's hand (`seat` false) or the middle of their seat. */
  readonly from: Place & { readonly seat: boolean };
  /** The joker's place in the trick, in units. */
  readonly target: Place;
  readonly onEnd: () => void;
}

/** The slap timings, in seconds: the concept's, with the plan's totals (9bw.F.1 and 9bw.F.4). */
export const SLAP_TIMES = {
  full: { hit: 0.3, boom: 1.2, fly: 0.35 },
  short: { hit: 0.22, boom: 0.69, fly: 0.24 },
} as const;
/** The seat rocks for this long after the last card lands (the CSS .seat-hit, 250 ms). */
export const ROCK_S = 0.25;
/** The joker scene lengths (9bw.G): full 2.0 s, short 1.0 s. */
export const JOKER_S = { full: 2.0, short: 1.0 } as const;
/**
 * 9bw.Q.3 and 9bw.Q.3b (5.1.2): the slap's sizes. Z scales the burst, the ring and the boom stars and moves the
 * slapping card's centre (-40 Z); CS is the slapping card's size. Both paces are 15% bigger than in 5.1.1
 * (1.0 → 1.15 and 0.78 → 0.9; card 1.08 → 1.24 and 0.86 → 0.99). The full slap stays the bigger one.
 */
export const SLAP_SCALE = {
  full: { z: 1.15, cs: 1.24 },
  short: { z: 0.9, cs: 0.99 },
} as const;

// ---------------------------------------------------------------------------
// The scenes
// ---------------------------------------------------------------------------

/** The slap scene (9bw.F). Full holds until its pop-up closes; short runs alone (1.35 s with three cards). */
export function slapScene(o: SlapOpts): Scene {
  const full = o.pace === 'full';
  const S = FX_STYLES[o.theme];
  const T = SLAP_TIMES[o.pace];
  const Z = SLAP_SCALE[o.pace].z;
  const CS = SLAP_SCALE[o.pace].cs;
  const CP = { x: 0, y: -40 * Z, r: -0.07, s: CS };
  const n = o.trick.length;
  const stagger = Math.min(0.06, 0.24 / Math.max(1, n - 1));
  const F = T.boom + 0.05;
  const ARR = F + Math.max(0, n - 1) * stagger + T.fly;
  const END = ARR + ROCK_S;
  const fired = { hit: false, fly: false, rock: false };
  const wordY = CP.y + (CARD_H / 2) * CS + 2;
  const wordW = 0.6 * CARD_W * CS;
  return {
    length: END,
    hold: o.waitWhile ? { at: T.boom - 0.02, until: () => !o.waitWhile!(), onHold: o.onHold } : undefined,
    draw(g, t) {
      g.save();
      g.translate(o.geo.cx, o.geo.cy);
      g.scale(o.geo.k, o.geo.k);
      shake(g, t, [[T.hit, full ? 1 : 0.5], [T.boom, full ? 0.35 : 0], [ARR, 0.3]]);
      if (t >= T.hit && !fired.hit) { fired.hit = true; o.onHit(); }
      if (t >= F && !fired.fly) { fired.fly = true; o.onFly(); }
      if (t >= ARR && !fired.rock) { fired.rock = true; o.onRock(); }
      const slapper = o.trick[n - 1];

      // 9bw.P.1 (5.1.1): the burst is drawn first and the slapping card after it, so the card is in front of the
      // burst and its corner number and suit stay readable. The word goes over the card's bottom edge (9bw.F.2).
      // 9bw.Q.3 (5.1.2): the ring, the burst and the boom stars are drawn at the scene's scale Z (the concept's), so a
      // short slap's burst is in proportion to its smaller card. The card, the word and the flying cards are not.
      g.save();
      g.scale(Z, Z);
      ring(g, 0, 0, seg(t, T.hit, T.hit + 0.4), 230, S.comet);
      slapBurst(g, t, S.slap as SlapStyle, T.hit, T.boom, false);
      const p = seg(t, T.boom, T.boom + 0.5);
      if (p > 0 && p < 1) {
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * TAU + 0.5;
          const d = mix(40, 210, out(p));
          star(g, Math.cos(a) * d, Math.sin(a) * d, 10, 4.5, p * 7 + i);
          g.globalAlpha = 1 - p * p;
          g.fillStyle = `rgb(${S.comet.join(',')})`;
          g.fill();
          g.globalAlpha = 1;
        }
      }
      g.restore();

      // The slapping card: from its hand (or from its seat, turned over in the first half) to the middle.
      if (slapper && t < F) {
        if (t < T.hit) {
          const q = seg(t, 0, T.hit);
          const e = q ** 2.2;
          const l = Math.sin(Math.min(q * 1.5, 1) * (Math.PI / 2));
          const x = mix(o.from.x, CP.x, e);
          const y = mix(o.from.y, CP.y, e) - 60 * Math.sin(q * Math.PI);
          const r = mix(o.from.r, CP.r, e) + Math.sin(q * Math.PI) * 0.4;
          const s = mix(mix(o.from.s, 1.5, l), CS, e);
          const turning = o.from.seat && q < 0.5;
          const flip = o.from.seat ? Math.max(0.06, Math.abs(1 - 2 * Math.min(1, q * 2))) : 1;
          cardAt(g, o.theme, turning ? 'back' : slapper.id, x, y, r, s, 1, flip);
        } else {
          const b = 1 + 0.1 * Math.exp(-(t - T.hit) * 12) + 0.012 * Math.sin((t - T.hit) * 34);
          cardAt(g, o.theme, slapper.id, CP.x, CP.y, CP.r, CS * b);
        }
      }
      if (slapper && t >= T.hit && t < F) {
        const gone = seg(t, T.boom + 0.06, T.boom + 0.32);
        slapWord(g, S.slap, 0, wordY, wordW, 1 - gone, 0.88 * back(seg(t, T.hit, T.hit + 0.17), 2.6));
      }

      // The trick's cards go to the slapped seat, 60 ms apart (240 ms at most from the first to the last).
      for (let j = 0; j < n; j++) {
        const piece = o.trick[j];
        if (!piece) continue;
        const start = F + j * stagger;
        const q = seg(t, start, start + T.fly);
        if (q <= 0 || q >= 1) continue;
        const from: Place = j === n - 1 ? CP : piece;
        const tg = o.target;
        for (let z = 3; z > 0; z--) {
          const qz = Math.max(0, q - z * 0.05);
          const ez = io(qz);
          flyCard(g, o.theme, piece.id, from, tg, j, ez, 0.14);
        }
        flyCard(g, o.theme, piece.id, from, tg, j, io(q), 1);
      }

      // Short: no pop-up, so the words are on the canvas (9bw.F.4).
      if (!full) {
        const a = seg(t, T.hit + 0.1, T.hit + 0.2) * (1 - seg(t, T.boom - 0.02, T.boom + 0.08));
        plate(g, o.font, o.plate, 0, 128 * Z, a, 0.7 + 0.3 * back(seg(t, T.hit + 0.1, T.hit + 0.28)), 17);
      }
      g.restore();
    },
    end: o.onEnd,
  };
}

/** One card on its way to the slapped seat: the concept's bend, turn and shrink. e is the eased progress. */
function flyCard(g: CanvasRenderingContext2D, theme: Theme, id: string, from: Place, tg: { x: number; y: number }, j: number, e: number, a: number): void {
  const x = mix(from.x, tg.x, e);
  const y = mix(from.y, tg.y, e) - 70 * Math.sin(e * Math.PI) * (j - 0.6);
  const r = mix(from.r, from.r + TAU + Math.PI / 2, e);
  const s = mix(from.s, 0.42, e);
  cardAt(g, theme, id, x, y, r, s, a);
}

/**
 * The joker scene (9bw.G). Full (the concept's joker): lift from the hand, wobble in the middle, then travel to
 * the joker's place in the trick. Short (joker2): lift, then travel.
 */
export function jokerScene(o: JokerOpts): Scene {
  const full = o.pace === 'full';
  const S = FX_STYLES[o.theme];
  const L = JOKER_S[o.pace];
  const P = full ? 0.25 : 0.1;
  const M = full ? 0.72 : 0.48;
  const D = full ? 1.55 : 0.82;
  const E = full ? 1.82 : 1.0;
  const tg = o.target;
  const ring0 = full ? 110 : 80;
  return {
    length: L,
    draw(g, t) {
      g.save();
      g.translate(o.geo.cx, o.geo.cy);
      g.scale(o.geo.k, o.geo.k);
      if (full) shake(g, t, [[E, 0.35]]);
      // The light behind the joker: the full one dims the table; both have rays.
      const on = full ? seg(t, 0.45, M) * (1 - seg(t, D, E)) : seg(t, 0.25, M) * (1 - seg(t, D, E));
      if (full) dimAll(g, 0.5 * on);
      rays(g, full ? 300 * mix(0.5, 1, out(on)) : 190, full ? t * 0.9 : t * 1.2, (full ? 0.55 : 0.5) * on, S.comet);

      if (t >= P) {
        const hx = o.from.x;
        const hy = o.from.y;
        const hr = o.from.r;
        let x: number;
        let y: number;
        let r: number;
        let s: number;
        let f = 1;
        if (full && t < M) {
          const q = io(seg(t, P, M));
          x = mix(hx, 0, q);
          y = mix(hy, 0, q) - 40 * Math.sin(q * Math.PI);
          r = mix(hr, 0, q);
          s = mix(o.from.s, 2, back(q, 1.2));
          f = q >= 1 ? 1 : Math.cos(q * TAU);
        } else if (full && t < D) {
          const l = t - M;
          const k = Math.exp(-l * 1.4);
          x = 0;
          y = -Math.abs(Math.sin(l * 15)) * 12 * k;
          r = Math.sin(l * 15) * 0.11 * k;
          s = 2 + Math.sin(l * 30) * 0.04 * k;
        } else if (full) {
          const q = io(seg(t, D, E));
          x = mix(0, tg.x, q);
          y = mix(0, tg.y, q);
          r = mix(0, tg.r - TAU, q);
          s = mix(2, tg.s, q);
        } else {
          const q = io(seg(t, P, M));
          const z = io(seg(t, D, E));
          x = mix(mix(hx, 0, q), tg.x, z);
          y = mix(mix(hy, 0, q), tg.y, z);
          r = mix(hr, 0, q) + tg.r * z;
          s = mix(mix(o.from.s, 1.15, q), tg.s, z);
        }
        cardAt(g, o.theme, 'joker', x, y, r, s, 1, f);
      }

      // "HA!": one by the joker, and on the full one four more round it (the concept's words).
      const k = seg(t, M, M + 0.14) * (1 - seg(t, D, D + 0.1));
      if (k > 0) haWord(g, S, 92, -72, 0.2, back(k, 2), k, 44);
      if (full) {
        const spots: ReadonlyArray<readonly [number, number, number, number, number]> = [[-118, -96, -0.3, 0.8, 44], [112, -120, 0.25, 0.95, 54], [-112, 92, 0.2, 1.1, 50], [118, 78, -0.18, 1.22, 42]];
        spots.forEach(([x, y, r, d, size], i) => {
          const q = seg(t, d, d + 0.2);
          const a = 1 - seg(t, D - 0.05, D + 0.12);
          if (!q || a <= 0) return;
          const sc = back(q, 3);
          haWord(g, S, x, y - 8 * (t - d), r + Math.sin(t * 20 + i) * 0.05, sc, a, size);
        });
      }
      ring(g, 0, 16, seg(t, E, E + (full ? 0.35 : 0.25)), ring0, S.comet);
      g.restore();
    },
    end: o.onEnd,
  };
}

// ---------------------------------------------------------------------------
// Starting the scenes
// ---------------------------------------------------------------------------

/** The scene that is running: a slap or a joker, or nothing. */
let running: 'slap' | 'joker' | null = null;
let jokerFull = false;

/**
 * True while a joker scene plays (full or short): the computer players wait for it (9bw.G, 9bw.P.3). People never
 * wait. A short joker holds the computers too, so the next card cannot land on a joker still in the air.
 */
export function fxHolding(): boolean {
  return running === 'joker';
}

/** True while a joker scene plays: the trick's end waits for it. */
export function jokerRunning(): boolean {
  return running === 'joker';
}

/**
 * 9bw.P.3 (5.1.1): the joker scene's travel part starts here (its own 'D' in the concept), and the joker lands
 * this long after it: full 1.82 - 1.55 = 0.27 s, short 1.0 - 0.82 = 0.18 s.
 */
const JOKER_TRAVEL = { full: 1.55, short: 0.82 } as const;

/**
 * 9bw.P.3 (5.1.1): a card played while a joker scene runs ends it early, but the joker still lands. If the scene is
 * not yet at its travel part, it jumps there, so the joker flies into its place instead of vanishing. A tap still
 * finishes it at once (finishScene, unchanged). Does nothing when no joker scene runs.
 */
export function landJoker(): void {
  if (running !== 'joker') return;
  stage.seek(JOKER_TRAVEL[jokerFull ? 'full' : 'short']);
}

/**
 * Starts the slap scene. `rate` is 2 under quick play (the trick's animation runs at half time then). `from` is the
 * scene time to start at: a phone that is late starts part-way, so every phone is at the same moment (host clock).
 */
export function playSlap(o: SlapOpts, rate = 1, from = 0): void {
  running = 'slap';
  const scene = slapScene(o);
  void stage.play({ ...scene, end: () => { running = null; scene.end?.(); } }, from, rate);
}

/**
 * Starts the joker scene. A tap anywhere ends it early: the scene stops drawing at once, and the tap itself is
 * not swallowed (no listener calls preventDefault or stopPropagation).
 */
export function playJoker(o: JokerOpts, rate = 1, from = 0): void {
  running = 'joker';
  jokerFull = o.pace === 'full';
  const scene = jokerScene(o);
  const onTap = (): void => { stage.finish(); };
  document.addEventListener('pointerdown', onTap, { capture: true, once: true });
  void stage.play({
    ...scene,
    end: () => {
      running = null;
      jokerFull = false;
      document.removeEventListener('pointerdown', onTap, { capture: true });
      scene.end?.();
    },
  }, from, rate);
}

/** Ends the scene that is running now (its end runs). */
export function finishScene(): void {
  stage.finish();
}

/**
 * The felt's geometry in pixels: its centre (the trick pile sits at 45% of the felt's height) and the size of one
 * unit, from the width of a card on the felt (a felt card is drawn at 0.62).
 */
export function cardGeo(felt: { readonly left: number; readonly top: number; readonly width: number; readonly height: number }, cardW: number): Geo {
  return { cx: felt.left + felt.width / 2, cy: felt.top + felt.height * 0.45, k: cardW / (CARD_W * 0.62) };
}

/** A rectangle on the page as a place in units (`turn` in radians). */
export function placeOf(r: { readonly x: number; readonly y: number; readonly w: number; readonly h: number }, geo: Geo, turn = 0): Place {
  return { x: (r.x + r.w / 2 - geo.cx) / geo.k, y: (r.y + r.h / 2 - geo.cy) / geo.k, r: turn, s: r.w / geo.k / CARD_W };
}

// ---------------------------------------------------------------------------
// Drawing helpers (the concept's)
// ---------------------------------------------------------------------------

/** The concept's shake: the stage moves a little after each hit. */
export function shake(g: CanvasRenderingContext2D, t: number, hits: ReadonlyArray<readonly [number, number]>): void {
  let k = 0;
  for (const [h, a] of hits) if (t >= h) k += a * Math.exp(-(t - h) * 10);
  g.translate(Math.sin(t * 95) * 9 * k, Math.cos(t * 83) * 11 * k);
}

/** A card's face, or the drawn back while its picture has not loaded (9bw.F: a scene never waits for a picture). */
export function cardAt(g: CanvasRenderingContext2D, theme: Theme, id: string, x: number, y: number, r: number, s: number, a = 1, flip = 1): void {
  if (a <= 0) return;
  const img = faceFor(theme, id);
  if (img) drawCard(g, img, x, y, r, s, a, flip);
  else drawBack(g, theme, x, y, r, s, a, flip);
}

/** The drawn back: a rounded card in the style's colours. */
export function drawBack(g: CanvasRenderingContext2D, theme: Theme, x: number, y: number, r: number, s: number, a: number, flip: number): void {
  const S = FX_STYLES[theme];
  g.save();
  g.globalAlpha *= a;
  g.translate(x, y);
  g.rotate(r);
  g.scale(s * flip, s);
  g.beginPath();
  g.roundRect(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H, CARD_W * S.r);
  g.fillStyle = S.logo.side[0] ?? '#444';
  g.fill();
  g.lineWidth = 3;
  g.strokeStyle = S.logo.rim;
  g.stroke();
  g.restore();
}

/** The concept's ring: it grows from the centre and fades. k is the progress (drawn only between 0 and 1). */
export function ring(g: CanvasRenderingContext2D, x: number, y: number, k: number, R: number, c: readonly [number, number, number] | string = [251, 246, 233]): void {
  if (k <= 0 || k >= 1) return;
  const rgb = typeof c === 'string' ? c : c.join(',');
  g.strokeStyle = `rgba(${rgb},${0.7 * (1 - k)})`;
  g.lineWidth = 10 * (1 - k) + 0.5;
  g.beginPath();
  g.arc(x, y, mix(20, R, out(k)), 0, TAU);
  g.stroke();
}

/** The concept's rays, fanned out from the centre. */
export function rays(g: CanvasRenderingContext2D, R: number, rot: number, a: number, comet: readonly [number, number, number], n = 12): void {
  if (a <= 0) return;
  const q = g.createRadialGradient(0, 0, 0, 0, 0, R);
  q.addColorStop(0, `rgba(${comet.join(',')},${a})`);
  q.addColorStop(1, `rgba(${comet.join(',')},0)`);
  g.fillStyle = q;
  for (let i = 0; i < n; i++) {
    const b = rot + (i / n) * TAU;
    g.beginPath();
    g.moveTo(0, 0);
    g.arc(0, 0, R, b, b + TAU / n / 2);
    g.closePath();
    g.fill();
  }
}

/** The concept's dim: the whole table goes dark by a. */
export function dimAll(g: CanvasRenderingContext2D, a: number): void {
  if (a <= 0) return;
  g.fillStyle = `rgba(0,0,0,${a})`;
  g.fillRect(-1e4, -1e4, 2e4, 2e4);
}

/**
 * The SLAP! word (the burst's word), kept narrower than the card (maxW) so the corners stay clear: it sits over
 * the card's bottom edge (9bw.F.2).
 */
function slapWord(g: CanvasRenderingContext2D, C: SlapStyle, x: number, y: number, maxW: number, a: number, s: number): void {
  if (a <= 0 || s <= 0) return;
  g.save();
  g.globalAlpha *= a;
  g.translate(x, y);
  g.scale(s, s);
  g.rotate(-0.05);
  g.font = `${C.w} ${C.s}px "${C.f}"`;
  g.letterSpacing = '0px';
  const z = Math.min(1, maxW / g.measureText('SLAP!').width);
  g.scale(z, z);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.lineWidth = 17;
  g.strokeStyle = C.st;
  g.strokeText('SLAP!', 4, 9);
  g.strokeText('SLAP!', 0, 3);
  const f = g.createLinearGradient(0, -38, 0, 42);
  C.txt.forEach((k, i) => f.addColorStop(i / 2, k));
  g.fillStyle = f;
  g.fillText('SLAP!', 0, 3);
  g.restore();
}

/** A "HA!" in the style's slap face, the concept's joker word (stroked dark, filled with the logo's face colour). */
export function haWord(g: CanvasRenderingContext2D, S: FxStyle, x: number, y: number, r: number, s: number, a: number, size: number): void {
  if (a <= 0) return;
  g.save();
  g.globalAlpha *= a;
  g.translate(x, y);
  g.rotate(r);
  g.scale(s, s);
  g.font = `${S.slap.w} ${size}px "${S.slap.f}"`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.lineWidth = 10;
  g.strokeStyle = '#14110e';
  g.strokeText('HA!', 1, 3);
  g.fillStyle = S.logo.face[1] ?? '#fff';
  g.fillText('HA!', 0, 0);
  g.restore();
}

/** A pill with words on it: the short slap's "X slapped Y" (the concept's plate). */
export function plate(g: CanvasRenderingContext2D, font: string, txt: string, x: number, y: number, a: number, s: number, size: number, maxW = Infinity): void {
  if (a <= 0) return;
  g.save();
  g.globalAlpha *= a;
  g.translate(x, y);
  g.scale(s, s);
  g.font = `700 ${size}px ${font}`;
  g.letterSpacing = '0px';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  // 9bh/9bw.H (5.2.0): a long line shrinks to fit maxW (units); the pill keeps its height ratio.
  const natural = g.measureText(txt).width + size * 1.7;
  const fit = natural > maxW ? maxW / natural : 1;
  if (fit < 1) { size *= fit; g.font = `700 ${size}px ${font}`; }
  const w = g.measureText(txt).width + size * 1.7;
  const h = size * 2;
  g.fillStyle = 'rgba(0,0,0,.35)';
  g.beginPath();
  g.roundRect(-w / 2, -h / 2 + 3, w, h, h / 2);
  g.fill();
  g.fillStyle = '#fbf6e9';
  g.beginPath();
  g.roundRect(-w / 2, -h / 2, w, h, h / 2);
  g.fill();
  g.fillStyle = '#1d1d1b';
  g.fillText(txt, 0, 1);
  g.restore();
}
