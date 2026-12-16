/**
 * 9bw.D (5.1.0): how much of a slap or a joker is shown. 9bw.V (5.2.1): every slap is short (the burst alone, no
 * pop-up). The first joker of a round is full, later ones short. Quick play (Fast forward or Skip) is always short.
 *
 * Pure: it reads the session's log, which every phone has, so every phone picks the same version.
 */

import type { LogEntry } from '../../session/types.ts';

export type Pace = 'full' | 'short';

/** The log entries of the round in progress: from its last roundStarted to the end (the entry being shown included). */
function thisRound(log: readonly LogEntry[]): readonly LogEntry[] {
  for (let i = log.length - 1; i >= 0; i--) {
    if (log[i]!.event.type === 'roundStarted') return log.slice(i);
  }
  return log;
}

/**
 * A slap's pace. 9bw.V item 1 (5.2.1): every slap is short, a round-ending one too (its pop-up is the last-place one,
 * which is not a slap pop-up). `over` and `quick` are kept in the signature so callers do not change.
 */
export function slapPace(log: readonly LogEntry[], quick: boolean, over = false): Pace {
  void log; void quick; void over;
  return 'short';
}

/** A joker's pace: the first joker of the round is full; quick play is always short. Jokers do not count as slaps. */
export function jokerPace(log: readonly LogEntry[], quick: boolean): Pace {
  if (quick) return 'short';
  const jokers = thisRound(log).filter((e) => e.event.type === 'jokerPlayed').length;
  return jokers <= 1 ? 'full' : 'short';
}

/**
 * How many tricks of this round have been resolved so far (the number of the trick in progress, from 0).
 * Used to make the card keys of a trick, so a redraw finds the same card.
 */
export function trickNumberOf(log: readonly LogEntry[]): number {
  return thisRound(log).filter((e) => e.event.type === 'trickResolved').length;
}
