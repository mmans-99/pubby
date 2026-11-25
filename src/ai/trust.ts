/**
 * Per-person trust (CODE.md 9at.3 step 2, 3.4.0). A computer player trusts a person's plays less each
 * time one of its hints about them turns out wrong. Trust is worked out from the whole game log, so it
 * is the same after Carry on: the driver replays the log (bots.ts) and caches the result by log length.
 *
 * Rules: start at `start`; a hint is broken when the player later plays, from their unknown cards, a
 * card the hint said they probably did not hold (rank above `above` in that suit): trust × `broken`,
 * once per hint. At each new round trust moves `recover` of the way back to `start`. Clamped.
 *
 * Only "above" hints count here. A "short" hint (few cards of a suit) needs the count of cards of that
 * suit a player has played, which this replay does not track; it still shapes the deals (read.ts).
 *
 * Fairness: the replay reads public events and the bot's own view (`seen`), like memory.ts does.
 */

import { isStandard, type Card } from '../rules/cards.ts';
import type { PlayerId, SessionEvent } from '../session/types.ts';
import { newMemory, remember } from './memory.ts';
import { hintsFrom } from './read.ts';
import type { AiSeen } from './seen.ts';

/** Trust per player; a missing player counts as trust 1 (weightOf in read.ts). */
export type TrustMap = Readonly<Partial<Record<PlayerId, number>>>;

export const TRUST_TUNING = {
  start: 0.8,
  broken: 0.7,
  recover: 0.2,
  floor: 0.2,
  ceiling: 1,
};

function clampTrust(t: number): number {
  return Math.min(TRUST_TUNING.ceiling, Math.max(TRUST_TUNING.floor, t));
}

/**
 * Trust in every player (`order`), for the computer player `me`, replayed from the whole log. `seen` is
 * the bot's current view: the same figures come out whenever the log and the view are the same.
 */
export function trustFrom(
  events: readonly SessionEvent[],
  me: PlayerId,
  order: readonly PlayerId[],
  seen: AiSeen,
): Record<PlayerId, number> {
  const trust: Record<PlayerId, number> = {};
  for (const p of order) trust[p] = TRUST_TUNING.start;
  const m = newMemory(me, 'normal', order);
  const broken = new Set<number>();
  // Only Easy forgets with the random number, and this replay is never Easy.
  const noRandom = (): number => 0.5;
  for (const e of events) {
    if (e.type === 'roundStarted') {
      for (const p of order) {
        const t = trust[p] ?? TRUST_TUNING.start;
        trust[p] = clampTrust(t + TRUST_TUNING.recover * (TRUST_TUNING.start - t));
      }
    }
    if (e.type === 'cardPlayed' && e.player !== me && isStandard(e.card)) {
      const card: Card = e.card;
      for (const h of hintsFrom(m)) {
        if (h.player !== e.player || h.kind !== 'above' || broken.has(h.seq)) continue;
        if (h.suit !== card.suit || card.rank <= h.above) continue;
        // A card the bot already knew to be theirs is a fact, not a surprise.
        if (m.known[e.player]?.has(card.id)) continue;
        broken.add(h.seq);
        trust[e.player] = clampTrust((trust[e.player] ?? TRUST_TUNING.start) * TRUST_TUNING.broken);
      }
    }
    remember(m, [e], noRandom, seen);
  }
  return trust;
}
