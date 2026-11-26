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
 *
 * Known limit (3.4.1, accepted in 9at.3 decisions 4): the replay passes the bot's CURRENT view (`seen`)
 * for every past event, not the view it had at each old decision. So a log replayed later can give
 * slightly different trust from what the bot had at the time. It is still fair (only the bot's own hand
 * and public events feed it), and Live and Carry on agree because both replay the same log the same way.
 *
 * 3.4.1: trust starts at full (1.0), so honest players are not read as less trustworthy before any hint
 * has been broken. Trust can still only fall through a broken hint, and it recovers toward 1.0.
 */

import { isStandard, type Card } from '../../src/rules/cards.ts';
import type { PlayerId, SessionEvent } from '../../src/session/types.ts';
import { newMemory, remember } from './memory.ts';
import { hintsFrom } from './read.ts';
import type { AiSeen } from './seen.ts';

/** Trust per player; a missing player counts as trust 1 (weightOf in read.ts). */
export type TrustMap = Readonly<Partial<Record<PlayerId, number>>>;

/** 3.4.1: `start` is 1.0 (was 0.8 in 3.4.0). `recover` moves trust that fraction of the way back to `start`. */
export const TRUST_TUNING = {
  start: 1.0,
  broken: 0.7,
  recover: 0.2,
  floor: 0.2,
  ceiling: 1,
};

function clampTrust(t: number): number {
  return Math.min(TRUST_TUNING.ceiling, Math.max(TRUST_TUNING.floor, t));
}

/** Trust after one round's recovery: `recover` of the way back to `start`, clamped. Used by trustFrom. */
export function recoverTrust(t: number): number {
  return clampTrust(t + TRUST_TUNING.recover * (TRUST_TUNING.start - t));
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
        trust[p] = recoverTrust(trust[p] ?? TRUST_TUNING.start);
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
