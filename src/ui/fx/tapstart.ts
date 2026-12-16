/**
 * 9bx (5.3.0, 5.3.1): "Tap to start" in the opening. Pure timing, no DOM (tests/ui/tapstart.test.ts).
 *
 * In the long opening the logo always stops after a small rise (GATE seconds, RISE_UNITS × u up) and waits; "Tap to
 * start" comes in under it, whether the music is on or off and whether the sound is blocked or not (9bx.G.1). On the
 * tap the logo slides from where it is (rise plus float) to the dock, so the movement never cuts or jumps.
 *
 * Scene time: `tau` is the time the rest of the opening uses (the 5.2.3 timeline). While the gate waits, tau stays at
 * SLIDE, and after the tap tau = t - GATE, so the opening resumes exactly where 5.2.3 would have been.
 */

import { io, seg } from './draw.ts';

/** The rise after the slide starts, in seconds (9bx.2). */
export const GATE = 0.45;
/** How far the logo rises, in units of u (9bx.2). */
export const RISE_UNITS = 30;
/** The gentle float while waiting: this many px up and down, one cycle every FLOAT_PERIOD seconds (9bx.2). */
export const FLOAT_PX = 3;
export const FLOAT_PERIOD = 3;
/** The slide to the dock (5.2.3's 0.6 s). */
export const SLIDE_LEN = 0.6;
/** The word drop in the logo block (logo.ts drawWord: translate(0, 50)). */
export const WORD_DROP = 50;
/** The words sit this far under the drawn logo, and at least this far inside the screen (9bx.3). */
export const WORDS_GAP = 40;
export const WORDS_EDGE = 24;

export interface GateInput {
  /** The join-link opening (the short version) never waits. */
  readonly short: boolean;
  /** Reduced motion turns the opening off, so there is no gate either. */
  readonly motion: boolean;
  /** A tap already came during the opening (it skipped to the slide and unlocked the sound). */
  readonly tappedEarly: boolean;
}

/**
 * 9bx.G.1: whether the opening waits for a tap. Decided once, at the first frame at or after the slide. It does not
 * look at the music or at the sound: the tap is always asked for in the long opening.
 */
export function gateOn(i: GateInput): boolean {
  return !i.short && i.motion && !i.tappedEarly;
}

/** 9bx.2: the float in px after `hold` seconds of waiting. It starts at 0, so nothing jumps when the wait begins. */
export function floatPx(hold: number): number {
  return hold > 0 ? FLOAT_PX * Math.sin((2 * Math.PI * hold) / FLOAT_PERIOD) : 0;
}

export interface PlaceInput {
  readonly slide: number;
  readonly gate: boolean;
  /** The opening's unit (px per block unit): u = min(W / 360, H / 400, 2.2). */
  readonly u: number;
  /** Seconds the logo has waited so far (its own clock). */
  readonly hold: number;
  /** The float frozen at the tap, or null while waiting. */
  readonly tapFloat: number | null;
}

export interface Place {
  /** The time the rest of the opening uses (tau, see the header). */
  readonly tau: number;
  /** How far the logo has slid to the dock, 0 to 1. */
  readonly k: number;
  /** Px up from the middle of the screen, before the slide (the rise and the float). */
  readonly lift: number;
}

/** Where the logo is at scene time t. With the gate off this is exactly the 5.2.3 timeline (lift 0, tau t). */
export function placeAt(t: number, p: PlaceInput): Place {
  const slide = p.slide;
  if (!p.gate) return { tau: t, k: io(seg(t, slide, slide + SLIDE_LEN)), lift: 0 };
  const end = slide + GATE;
  if (t < slide) return { tau: t, k: 0, lift: 0 };
  if (t < end) return { tau: slide, k: 0, lift: -RISE_UNITS * p.u * io(seg(t, slide, end)) };
  const tau = t - GATE;
  const lift = -RISE_UNITS * p.u + (p.tapFloat ?? floatPx(p.hold));
  return { tau, k: io(seg(tau, slide, slide + SLIDE_LEN)), lift };
}

/**
 * 9bx.3: the bottom of the painted logo in px. `paintedBottom` is the lowest painted row of the word's sprite, in
 * block units from the sprite's centre (measured once from the picture, 9bx.F.5); `scale` is the logo's scale on screen.
 */
export function logoBottom(H: number, lift: number, scale: number, paintedBottom: number): number {
  return H / 2 + lift + (WORD_DROP + paintedBottom) * scale;
}

/** 9bx.3: the top of "Tap to start": WORDS_GAP under the logo, and at least WORDS_EDGE inside the screen. */
export function wordsTop(bottom: number, wordsH: number, H: number): number {
  return Math.max(WORDS_EDGE, Math.min(bottom + WORDS_GAP, H - WORDS_EDGE - wordsH));
}
