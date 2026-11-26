/**
 * The hidden "What they think" readout (CODE.md 9at.2 step 5, 3.3.0). Pure: it only describes what a
 * computer player believes from its weighted deals, so it can be shown on a test phone (?learnlog=1).
 * It uses its own seeded rng, so opening the sheet never changes the game's random sequence.
 */
import { isStandard, SUITS, type Suit } from '../../src/rules/cards.ts';
import type { Rng } from '../../src/rules/rng.ts';
import type { PlayerId } from '../../src/session/types.ts';
import type { Memory } from './memory.ts';
import { weightedDeals } from './read.ts';
import { HARD_POOL } from './search.ts';
import type { AiSeen } from './seen.ts';

/** Beliefs below this share of the weighted deals are not shown. */
export const SHOW_MIN = 0.5;
/** The strongest beliefs shown per other player. */
export const SHOW_PER_PLAYER = 2;

interface Belief { share: number; text: string }

/** Lines for one computer player: for each other player still holding cards, their two strongest beliefs. */
export function beliefLines(m: Memory, seen: AiSeen, rng: Rng, nameOf: (p: PlayerId) => string): string[] {
  const deals = weightedDeals(m, seen, HARD_POOL, HARD_POOL, rng);
  if (deals.length === 0) return [];
  const share = (pred: (d: Record<PlayerId, { suit?: Suit; rank?: number; kind: string }[]>) => boolean): number =>
    deals.filter((d) => pred(d as never)).length / deals.length;
  const out: string[] = [];
  for (const p of m.order) {
    if (p === m.me) continue;
    if ((seen.view.players.find((x) => x.id === p)?.cardCount ?? 0) === 0) continue;
    const beliefs: Belief[] = [];
    for (const suit of SUITS) {
      const hasSuit = (d: Record<string, readonly unknown[]>): boolean =>
        (d[p] ?? []).some((c) => isStandard(c as never) && (c as { suit: Suit }).suit === suit);
      const hasHigh = (d: Record<string, readonly unknown[]>): boolean =>
        (d[p] ?? []).some((c) => isStandard(c as never) && (c as { suit: Suit; rank: number }).suit === suit && (c as { rank: number }).rank > 10);
      const outShare = share((d) => !hasSuit(d as never));
      const highShare = share((d) => !hasHigh(d as never));
      if (outShare >= SHOW_MIN) beliefs.push({ share: outShare, text: `${nameOf(p)}: probably out of ${suit} (${pct(outShare)})` });
      if (highShare >= SHOW_MIN) beliefs.push({ share: highShare, text: `${nameOf(p)}: probably no high ${suit} (${pct(highShare)})` });
    }
    beliefs.sort((a, b) => b.share - a.share);
    for (const b of beliefs.slice(0, SHOW_PER_PLAYER)) out.push(b.text);
  }
  return out;
}

function pct(share: number): string {
  return `${Math.round(share * 100)}%`;
}
