/**
 * The situation (CODE.md 9at.3 step 3, 3.4.0): how much risk a computer player should take, from public
 * facts only (cards left in hand, game scores). It multiplies the risk weight of Normal's lead and
 * follow choices; Hard uses it only as a tie-break (decide.ts). Easy never uses it.
 */

import type { AiSeen } from './seen.ts';

export const SITUATION_TUNING = {
  /** I hold the most cards of the players left, and at least this times their average: play safer. */
  crowdedRatio: 1.5,
  crowded: 1.2,
  /** I hold the fewest of the players left, and at most this share of their average: take more risk. */
  sparseRatio: 0.5,
  sparse: 0.85,
  /** My game total is within this many points of the lowest total (or the lowest): take a little more risk. */
  worstGap: 2,
  worst: 1.1,
  /** I lead the game by this many points or more: play a little safer. */
  leadGap: 5,
  leading: 0.9,
  /** The product is kept within these bounds. */
  min: 0.8,
  max: 1.25,
};

export interface Situation {
  /** The risk multiplier, clamped to SITUATION_TUNING.min..max. */
  readonly scale: number;
  /** Round reason: 'most' (many cards left, play safer), 'fewest' (few left, take risks), or null. */
  readonly round: 'most' | 'fewest' | null;
  /** Game reason: 'worst' (near the bottom, take risks), 'leading' (well ahead, play safer), or null. */
  readonly game: 'worst' | 'leading' | null;
}

export function situationOf(seen: AiSeen): Situation {
  const me = seen.me;
  const T = SITUATION_TUNING;
  const counts = seen.view.players.map((p) => ({ id: p.id, n: p.cardCount }));
  const mine = counts.find((c) => c.id === me)?.n ?? 0;
  const others = counts.filter((c) => c.id !== me && c.n > 0).map((c) => c.n);

  let roundScale = 1;
  let round: Situation['round'] = null;
  if (mine > 0 && others.length > 0) {
    const avg = others.reduce((a, b) => a + b, 0) / others.length;
    if (mine >= Math.max(...others) && mine >= T.crowdedRatio * avg) {
      roundScale = T.crowded;
      round = 'most';
    } else if (mine <= Math.min(...others) && mine <= T.sparseRatio * avg) {
      roundScale = T.sparse;
      round = 'fewest';
    }
  }

  const scores = seen.session.scores;
  const players = seen.session.order.filter((id) => id !== me);
  let gameScale = 1;
  let game: Situation['game'] = null;
  if (players.length > 0) {
    const mineScore = scores[me] ?? 0;
    const theirs = players.map((id) => scores[id] ?? 0);
    const lowest = Math.min(mineScore, ...theirs);
    if (mineScore - lowest <= T.worstGap) {
      gameScale = T.worst;
      game = 'worst';
    } else if (mineScore - Math.max(...theirs) >= T.leadGap) {
      gameScale = T.leading;
      game = 'leading';
    }
  }

  const scale = Math.min(T.max, Math.max(T.min, roundScale * gameScale));
  return { scale, round, game };
}

/** Just the multiplier (moves.ts). */
export function situationScale(seen: AiSeen): number {
  return situationOf(seen).scale;
}
