/**
 * 9bm.B (4.1.0, PROJECT.md 12ak, CODE.md 9bm.B): the style layer. A styled computer is a Like people computer at the
 * style's base level, plus this thin layer that may change some of its choices with fixed chances. Pure: it reads only
 * what the seat may see (seen.view, Memory, its own hand) and its rng draws.
 */

import { isStandard, SUITS, type Card, type StandardCard, type Suit } from '../rules/cards.ts';
import type { Rng } from '../rules/rng.ts';
import type { PlayerId } from '../session/types.ts';
import { yetToPlay } from './eval.ts';
import type { Memory } from './memory.ts';
import type { AiSeen } from './seen.ts';
import { STYLE_HABIT, type PlayStyle } from './playstyles.ts';

type Phase = 'early' | 'mid' | 'late';

function byRankDesc(cards: readonly StandardCard[]): StandardCard[] {
  return [...cards].sort((a, b) => b.rank - a.rank);
}

/** How many standard cards I hold of each suit (only suits I hold). */
function suitCounts(std: readonly StandardCard[]): Map<Suit, number> {
  const out = new Map<Suit, number>();
  for (const c of std) out.set(c.suit, (out.get(c.suit) ?? 0) + 1);
  return out;
}

/** My highest card of the suit that is also my shortest suit on ties (SUITS order). Used for slaps. */
function slapHighest(std: readonly StandardCard[]): StandardCard | undefined {
  const counts = suitCounts(std);
  return [...std].sort((a, b) => {
    if (b.rank !== a.rank) return b.rank - a.rank;
    return (counts.get(a.suit) ?? 0) - (counts.get(b.suit) ?? 0) || SUITS.indexOf(a.suit) - SUITS.indexOf(b.suit);
  })[0];
}

/** The highest card of my shortest suit (fewest cards held; ties in SUITS order). */
function shortestSuitHighest(std: readonly StandardCard[]): StandardCard | undefined {
  const counts = suitCounts(std);
  let best: Suit | undefined;
  for (const s of SUITS) {
    const n = counts.get(s);
    if (n === undefined) continue;
    if (best === undefined || n < (counts.get(best) ?? Infinity)) best = s;
  }
  if (best === undefined) return undefined;
  return byRankDesc(std.filter((c) => c.suit === best))[0];
}

function phaseOf(n: number, startSize: number): Phase {
  if (n >= 0.66 * startSize) return 'early';
  if (n <= 4) return 'late';
  return 'mid';
}

/**
 * Lead habit (B.3, the engine's suit only). high = my highest if its rank is 11 or more; low = my lowest if its rank is
 * 6 or less; middle = the 7 to 10 card nearest 8.5 (ties: the lower). Null when no card fits (keep the engine's card).
 */
function leadHabit(suitCards: readonly StandardCard[], style: PlayStyle, phase: Phase, rng: Rng): StandardCard | null {
  const r = rng();
  const high = style.leadHigh[phase];
  const sorted = [...suitCards].sort((a, b) => a.rank - b.rank);
  if (r < high) {
    const top = sorted[sorted.length - 1];
    return top && top.rank >= 11 ? top : null;
  }
  if (r < high + style.leadLow) {
    const low = sorted[0];
    return low && low.rank <= 6 ? low : null;
  }
  const mid = sorted
    .filter((c) => c.rank >= 7 && c.rank <= 10)
    .sort((a, b) => Math.abs(a.rank - 8.5) - Math.abs(b.rank - 8.5) || a.rank - b.rank)[0];
  return mid ?? null;
}

/**
 * The style's change to my card (B.3), given the engine's choice. Always returns a card from legalSet (else `chosen`).
 * `risk` is the lead risk the engine judged (0 when it did not judge one).
 */
export function styleCard(
  seen: AiSeen,
  m: Memory,
  style: PlayStyle,
  chosen: string,
  legalSet: ReadonlySet<string>,
  risk: number,
  rng: Rng,
): string {
  const v = seen.view;
  const hand: readonly Card[] = v.myHand;
  const std = hand.filter(isStandard);
  const engine = hand.find((c) => c.id === chosen);
  const engineStd = engine && isStandard(engine) ? engine : undefined;
  const legalStd = std.filter((c) => legalSet.has(c.id));
  const n = hand.length;

  if (v.ledSuit === null) {
    // Lead. 1. Early joker.
    const joker = hand.find((c) => c.kind === 'joker' && legalSet.has(c.id));
    if (joker && n >= 9 && risk > 0.25 && rng() < style.jokerEarly) return joker.id;

    // 2. Void slip: a suit some other player still holding cards is known to be out of.
    const count = (p: PlayerId): number => seen.view.players.find((x) => x.id === p)?.cardCount ?? 0;
    const bad = new Set<Suit>();
    for (const p of m.order) {
      if (p === seen.me || count(p) === 0) continue;
      for (const s of m.voids[p] ?? []) bad.add(s);
    }
    if (engineStd && !bad.has(engineStd.suit) && bad.size > 0) {
      const badHeld = legalStd.filter((c) => bad.has(c.suit));
      if (badHeld.length > 0 && rng() < style.voidSlip) {
        const counts = suitCounts(badHeld);
        let pick: Suit | undefined;
        for (const s of SUITS) {
          if (!counts.has(s)) continue;
          if (pick === undefined || (counts.get(s) ?? 0) > (counts.get(pick) ?? 0)) pick = s;
        }
        const low = legalStd.filter((c) => c.suit === pick).sort((a, b) => a.rank - b.rank)[0];
        if (low) return low.id;
      }
    }

    // 3. Lead habit, only for a standard engine card, inside its suit.
    if (engineStd && rng() < STYLE_HABIT) {
      const suitCards = legalStd.filter((c) => c.suit === engineStd.suit);
      const pick = leadHabit(suitCards, style, phaseOf(n, m.startSize), rng);
      if (pick) return pick.id;
    }
    return chosen;
  }

  const led = v.ledSuit;
  const holdLed = legalStd.some((c) => c.suit === led);

  if (holdLed) {
    // Follow. Over the top: the engine's card is under the current top, and someone after me is known void in the suit.
    const top = Math.max(0, ...m.trick.filter((t) => t.card.suit === led).map((t) => t.card.rank));
    const someoneVoid = yetToPlay(m, seen).some((p) => m.voids[p]?.has(led) === true);
    if (engineStd && engineStd.suit === led && engineStd.rank < top && someoneVoid && rng() < style.overTop) {
      const high = byRankDesc(legalStd.filter((c) => c.suit === led))[0];
      if (high) return high.id;
    }
    return chosen;
  }

  // Slap: I hold none of the led suit.
  if (legalStd.length === 0) return chosen;
  if (rng() < style.slapHigh) {
    const pick = slapHighest(legalStd);
    if (pick) return pick.id;
  }
  if (rng() < style.slapShort) {
    const pick = shortestSuitHighest(legalStd);
    if (pick && pick.id !== chosen) return pick.id;
  }
  return chosen;
}

/** Deal again (B.6), yes line: my hand's danger is above the line for its size. */
export function styleVoteYes(style: PlayStyle, avg: number, top: number, danger: number): boolean {
  return danger > avg - style.dealYesK * (top - avg);
}

/** Deal again (B.6), call line: the reshuffle call when my hand is above the call line. */
export function styleCallOk(style: PlayStyle, avg: number, top: number, danger: number): boolean {
  return danger > avg + style.dealCallC * (top - avg);
}

/**
 * Watching (B.8): FNV-1a 32-bit hash of `me:round`, then the murmur3 finaliser (9bm.G item 1: plain FNV-1a is uneven
 * on short strings), over 2^32. Same input, same answer.
 */
export function watchRoll(me: PlayerId, round: number): number {
  const text = `${me}:${round}`;
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b) >>> 0;
  h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35) >>> 0;
  h ^= h >>> 16; h >>>= 0;
  return h / 4294967296;
}
