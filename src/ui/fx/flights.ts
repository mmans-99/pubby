/**
 * 9bw.E (5.1.0), 9bw.P.4 (5.1.1): a normal card travels from where it was played to its place on the felt.
 *
 * A card played from your own hand starts at its hand card (`[data-card]`, read before the redraw); a card from
 * another seat starts in the middle of that seat, and turns over (a card back covers the face until the card is
 * edge-on, a third of the way in). The path is the concept's card (design/animations/moments.tail.js, SC.card): an
 * 18 px arc, a 16% size bump half way, a turn from the start angle, and a small settle when it lands.
 *
 * Each flight is kept by the card's key (round:trick:index, `data-fx-key`) with the host-clock time it started, so
 * a redraw puts the element back in mid-flight rather than starting it again (or cutting it short). No wait is
 * added: the next player may play while a card travels.
 */

import { motionOn } from './ghost.ts';
import { mix, out } from './draw.ts';

/** How long the travel to the felt takes, in ms (the concept's 300 ms). */
export const FLY_MS = 300;
/** 9bw.P.4: the small settle after the card lands, in ms. */
export const SETTLE_MS = 120;
/** 9bw.P.4: a flight in all (travel and settle), in ms. A flight is kept until this has passed. */
export const FLIGHT_MS = FLY_MS + SETTLE_MS;
/** A seat card starts at this share of its felt size (the concept's .42 over .62). */
const SEAT_SCALE = 0.68;

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

/** Where a card starts: its rectangle on the page, whether it came from a seat, its own turn (degrees) and width. */
export interface Origin extends Rect {
  /** The card came from another seat (it turns over), not from this phone's hand. */
  readonly seat: boolean;
  /** The turn the card had where it started (degrees): its hand angle, or 0 from a seat. */
  readonly turn: number;
  /** The card's width without any turn or scale (CSS pixels): the size its start is measured from. */
  readonly cw: number;
}

interface Flight {
  readonly from: Origin;
  /** Host-clock time (ms) the card was played. */
  readonly at: number;
}

const flights = new Map<string, Flight>();

/** A rectangle for an element, in viewport pixels, or null when there is none. */
export function rectOf(el: Element | null | undefined): Rect | null {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width === 0 && r.height === 0) return null;
  return { x: r.left, y: r.top, w: r.width, h: r.height };
}

/**
 * 9bw.R (5.1.3): a trick card's rectangle on the felt. The centre is on the page (`getBoundingClientRect`), but the
 * width and height are the card's own size (`offsetWidth` / `offsetHeight`), so a turned card (±14°) is not measured
 * as its wider outline. Null when there is no element or it has no size.
 */
export function cardRectOf(el: Element | null | undefined): Rect | null {
  if (!el) return null;
  const html = el as HTMLElement;
  const w = html.offsetWidth;
  const h = html.offsetHeight;
  if (!w || !h) return null;
  const r = el.getBoundingClientRect();
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height / 2;
  return { x: cx - w / 2, y: cy - h / 2, w, h };
}

/** The element's own turn in degrees (its `rotate`, set by the table or the fan), or 0. */
function turnOf(el: Element): number {
  return parseFloat(getComputedStyle(el).getPropertyValue('rotate')) || 0;
}

/**
 * Where a card starts (called before the redraw, so the old hand and seats are still on the page): its own hand
 * card when this phone shows it (`data-card`), otherwise the middle of its player's seat, turned over (`seat`).
 */
export function startOf(player: string | null, cardId: string | null): Origin | null {
  // A joker in the hand is any of the jokers ("joker" asks for one of them; the caller says whose turn it is).
  const sel = cardId === 'joker' ? '[data-card^="joker"]' : cardId ? `[data-card="${cssEsc(cardId)}"]` : null;
  const handEl = sel ? document.querySelector<HTMLElement>(sel) : null;
  const hand = handEl ? rectOf(handEl) : null;
  if (handEl && hand) return { ...hand, seat: false, turn: turnOf(handEl), cw: handEl.offsetWidth || hand.w };
  const seat = player ? rectOf(document.querySelector(`[data-seat="${cssEsc(player)}"]`)) : null;
  if (!seat) return null;
  // A card back's size from the seat: about the size of a card on the felt.
  const w = Math.min(seat.w, seat.h) * 0.6;
  const h = w * 1.4;
  return { x: seat.x + seat.w / 2 - w / 2, y: seat.y + seat.h / 2 - h / 2, w, h, seat: true, turn: 0, cw: w };
}

/**
 * Notes a card's flight from `from` (see startOf). Nothing is noted with reduced motion, or while Fast forward or
 * Skip runs (`quiet`: the card just appears).
 */
export function noteFlight(key: string, from: Origin | null, at: number, quiet: boolean): void {
  if (quiet || !motionOn() || !from) return;
  flights.set(key, { from, at });
}

/** Forgets every flight (a new game, or a reset). */
export function clearFlights(): void {
  flights.clear();
}

/** True while a flight is still running at host time `now` (for tests and checks). */
export function flightsRunning(now: number): number {
  let n = 0;
  for (const f of flights.values()) if (now - f.at < FLIGHT_MS) n++;
  return n;
}

/** One keyframe of a flight: a CSS transform at an offset (0 to 1 of FLIGHT_MS). */
export interface FlightFrame {
  readonly transform: string;
  readonly offset: number;
}

/** What a flight needs to draw its path. Distances are on screen (CSS pixels); angles in degrees. */
export interface FlightPlan {
  /** From the card's final centre to its start centre, on screen. */
  readonly dx: number;
  readonly dy: number;
  /** The card's own turn (its `rotate`): the transform is inside it, so the offsets are turned by −rot. */
  readonly rot: number;
  /** The start turn, on screen (its hand angle; 0 from a seat). */
  readonly r0: number;
  /** The start size relative to the final size (a hand card: its width ratio; a seat card: SEAT_SCALE). */
  readonly s0: number;
  readonly seat: boolean;
}

/**
 * The keyframes of one flight (9bw.P.4): the concept's path sampled at 10 steps over the travel (linear easing, the
 * easing is in the samples), then the settle at 60 and 120 ms. Pure, so it can be tested.
 */
export function flightFrames(p: FlightPlan): FlightFrame[] {
  const a = (p.rot * Math.PI) / 180;
  const frames: FlightFrame[] = [];
  const at = (ms: number): number => ms / FLIGHT_MS;
  for (let i = 0; i <= 10; i++) {
    const q = i / 10;
    const e = out(q);
    const lift = 18 * Math.sin(q * Math.PI);
    // On screen: (1 - e) of the way from the start, lifted by the arc.
    const vx = (1 - e) * p.dx;
    const vy = (1 - e) * p.dy - lift;
    // Inside the card's own turn: the offset turned by −rot.
    const lx = vx * Math.cos(a) + vy * Math.sin(a);
    const ly = -vx * Math.sin(a) + vy * Math.cos(a);
    const s = (p.s0 + (1 - p.s0) * e) * (1 + 0.16 * Math.sin(q * Math.PI));
    const flip = p.seat ? -Math.cos(Math.min(1, 1.5 * q) * Math.PI) : 1;
    const turn = mix(p.r0 - p.rot, 0, e);
    frames.push({
      transform: `translate(${fmt(lx, 2)}px, ${fmt(ly, 2)}px) rotate(${fmt(turn, 2)}deg) scale(${fmt(s * flip, 4)}, ${fmt(s, 4)})`,
      offset: at(q * FLY_MS),
    });
  }
  // The settle: the concept's 1 - 0.04 · exp(-16τ) · sin(34τ) on the size, ending at rest.
  const settle = (tau: number): number => 1 - 0.04 * Math.exp(-16 * tau) * Math.sin(34 * tau);
  frames.push({ transform: `scale(${fmt(settle(0.06), 4)})`, offset: at(FLY_MS + 60) });
  frames.push({ transform: 'none', offset: at(FLIGHT_MS) });
  return frames;
}

/**
 * After a redraw: each card that is still flying is set to where it is in its flight, from the host clock.
 * `root` is the page; the cards are the `[data-fx-key]` elements drawn in this redraw.
 */
export function attachFlights(root: ParentNode, now: number): void {
  for (const [key, f] of [...flights]) {
    const age = now - f.at;
    if (age >= FLIGHT_MS) {
      flights.delete(key);
      continue;
    }
    const el = root.querySelector<HTMLElement>(`[data-fx-key="${cssEsc(key)}"]`);
    if (!el || el.dataset.fxFlown === String(f.at)) continue;
    const to = el.getBoundingClientRect();
    const cw = el.offsetWidth;
    if (to.width === 0 || cw === 0) continue;
    el.dataset.fxFlown = String(f.at);
    // The element's own turn is in its transform's frame, so the offsets are turned by −rot in flightFrames.
    const plan: FlightPlan = {
      dx: f.from.x + f.from.w / 2 - (to.left + to.width / 2),
      dy: f.from.y + f.from.h / 2 - (to.top + to.height / 2),
      rot: turnOf(el),
      r0: f.from.turn,
      s0: f.from.seat ? SEAT_SCALE : f.from.cw / cw,
      seat: f.from.seat,
    };
    const kf = flightFrames(plan).map((fr) => ({ transform: fr.transform, offset: fr.offset }));
    const a = el.animate(kf, { duration: FLIGHT_MS, easing: 'linear', fill: 'backwards' });
    a.currentTime = age;
    if (f.from.seat) {
      // A card back covers the face until the card is edge-on (a third of the way in); it is then removed.
      const cover = document.createElement('div');
      cover.className = 'card-back fx-cover';
      cover.setAttribute('aria-hidden', 'true');
      el.append(cover);
      window.setTimeout(() => cover.remove(), Math.max(0, (FLY_MS / 3) - age));
    }
  }
}

/** The card's key on the felt: the round, the trick's number in the round, and its index in the trick. */
export function cardKey(round: number, trick: number, index: number): string {
  return `${round}:${trick}:${index}`;
}

/** A number for a CSS value, to a few decimals; tiny values print as 0 (never "-0.00"). */
function fmt(x: number, digits: number): string {
  return (Math.abs(x) < 0.5 * 10 ** -digits ? 0 : x).toFixed(digits);
}

function cssEsc(s: string): string {
  return s.replace(/["\\]/g, '\\$&');
}
