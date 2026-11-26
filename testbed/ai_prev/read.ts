/**
 * Reading the table (CODE.md 9at.2, 3.3.0). Pure: no DOM, no randomness except the `rng` passed in.
 *
 * A computer player keeps, for each other player, what their plays suggest about the hand they hold
 * now: a low lead while leading high was safe, a low card when going over was safe, a high card into
 * a slap risk (probably trying to empty a suit). These are hints, not facts. They only reweight the
 * imagined deals (`weightedDeals`): a deal that breaks a hint is less likely, but never impossible.
 *
 * Fairness: the hints come from the play history (memory.ts PlayNote), which is written only from
 * public events and the bot's own view (9av.A). Known cards (slapped, picked up, the bot's own) are
 * facts and never weighed: only the unknown cards of each deal can break a hint.
 */

import { isStandard, type Card, type Suit } from '../../src/rules/cards.ts';
import type { Rng } from '../../src/rules/rng.ts';
import type { PlayerId } from '../../src/session/types.ts';
import type { Memory, PlayNote } from './memory.ts';
import { sampleDeals } from './sample.ts';
import type { AiSeen } from './seen.ts';

/** Tuning for the reading (9at.1 item 4). `sharp` is how hard a strong hint on a trusted player pushes. */
export const READ_TUNING = {
  /** A hint with strength 1 and trust 1 multiplies a deal that breaks it once by (1 - sharp). */
  sharp: 0.75,
  /** Low lead: the lead risk under this counts as safe (9at.2 rule 1). */
  safeLead: 0.15,
  /** Low follow: the slap risk under this counts as safe (9at.2 rule 2). */
  safeFollow: 0.25,
  /** High card into danger: a follow of this rank or more while the slap risk is over `danger` (rule 4). */
  highRank: 12,
  danger: 0.5,
};

/** One belief from the plays. `above` hints say "probably no card of `suit` ranked above `above`"; `short` hints say "probably few cards of `suit`". */
export interface Hint {
  readonly player: PlayerId;
  readonly suit: Suit;
  readonly kind: 'above' | 'short';
  readonly above: number;
  readonly strength: number;
  readonly trick: number;
  /** The play note it came from (memory.ts PlayNote.seq): trust.ts counts each note's break once. */
  readonly seq: number;
}

/** A hint from one play, or none. The strength is set by the rule that fired. */
function hintFor(n: PlayNote): Hint | null {
  const base = { player: n.player, suit: n.card.suit, trick: n.trick, seq: n.seq };
  if (n.lead) {
    // Rule 1: a lead of rank r while the lead was safe. A sensible player leads their highest then.
    if (n.slapRiskAfter < READ_TUNING.safeLead) return { ...base, kind: 'above', above: n.card.rank, strength: 0.8 };
    return null;
  }
  if (!n.sameSuit) return null;
  // Rule 4: a high card into a real slap risk: probably trying to empty the suit.
  if (n.card.rank >= READ_TUNING.highRank && n.slapRiskAfter > READ_TUNING.danger) {
    return { ...base, kind: 'short', above: 0, strength: 0.5 };
  }
  // Rules 2 and 3 (one condition in the plan): a card under the top, when going over was safe.
  // Stronger when nobody is left to play after it, since then the player could always have gone over.
  if (n.card.rank < n.topBefore && (n.lastToPlay || n.slapRiskAfter < READ_TUNING.safeFollow)) {
    return { ...base, kind: 'above', above: n.card.rank, strength: n.lastToPlay ? 0.7 : 0.6 };
  }
  return null;
}

/**
 * The hints the table gives now: one per play note that still holds. A note ends when the player later
 * picks up cards of that suit, takes a hand, or receives a swap (memory.ts resetSuit).
 */
export function hintsFrom(m: Memory): Hint[] {
  const out: Hint[] = [];
  for (const n of m.history) {
    const reset = m.resetSuit[n.player]?.[n.card.suit] ?? -1;
    if (n.seq < reset) continue;
    const h = hintFor(n);
    if (h) out.push(h);
  }
  return out;
}

/** The unknown cards of one player in an imagined deal (the known ones are facts). */
function unknownCardsOf(m: Memory, deal: Readonly<Record<PlayerId, Card[]>>, p: PlayerId): Card[] {
  const known = m.known[p];
  return (deal[p] ?? []).filter((c) => !known?.has(c.id));
}

/** How many unknown cards of this deal break the hint. */
export function breaksOf(m: Memory, deal: Readonly<Record<PlayerId, Card[]>>, h: Hint): number {
  const cards = unknownCardsOf(m, deal, h.player).filter((c) => isStandard(c) && c.suit === h.suit);
  if (h.kind === 'above') return cards.filter((c) => isStandard(c) && c.rank > h.above).length;
  return Math.max(0, cards.length - 2);
}

/** The weight of one deal: each hint multiplies it by (1 - strength * trust * sharp) for each break. */
export function weightOf(
  m: Memory,
  deal: Readonly<Record<PlayerId, Card[]>>,
  hints: readonly Hint[],
  trust: Readonly<Partial<Record<PlayerId, number>>>,
): number {
  let w = 1;
  for (const h of hints) {
    const f = 1 - h.strength * (trust[h.player] ?? 1) * READ_TUNING.sharp;
    const breaks = breaksOf(m, deal, h);
    if (breaks > 0) w *= f ** breaks;
  }
  return w;
}

/** Imagined deals with the weight each one earns from the hints (9at.3: Normal uses the weights directly). */
export interface Weighted {
  readonly deals: Record<PlayerId, Card[]>[];
  readonly weights: number[];
}

/** `pool` imagined deals, each with its weight (no resampling). */
export function weightedSample(
  m: Memory,
  seen: AiSeen,
  pool: number,
  rng: Rng,
  trust: Readonly<Partial<Record<PlayerId, number>>> = {},
): Weighted {
  const deals = sampleDeals(m, seen, pool, rng);
  const hints = hintsFrom(m);
  return { deals, weights: deals.map((d) => weightOf(m, d, hints, trust)) };
}

/**
 * `keep` imagined deals drawn from `pool` imagined deals, each drawn by its weight (with replacement,
 * seeded by rng). With no hints every deal weighs 1, so this is a plain resample.
 */
export function weightedDeals(
  m: Memory,
  seen: AiSeen,
  pool: number,
  keep: number,
  rng: Rng,
  trust: Readonly<Partial<Record<PlayerId, number>>> = {},
): Record<PlayerId, Card[]>[] {
  const { deals, weights } = weightedSample(m, seen, pool, rng, trust);
  if (deals.length === 0) return deals;
  const total = weights.reduce((a, b) => a + b, 0);
  const out: Record<PlayerId, Card[]>[] = [];
  for (let k = 0; k < keep; k++) {
    let r = rng() * total;
    let i = 0;
    for (; i < weights.length - 1; i++) {
      r -= weights[i] ?? 0;
      if (r < 0) break;
    }
    out.push(deals[i] as Record<PlayerId, Card[]>);
  }
  return out;
}
