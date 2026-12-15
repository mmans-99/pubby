/**
 * 9bw.D (5.1.0): how much of a slap or a joker is shown. The first slap of a round is full (a pop-up and the
 * whole burst); later ones in the same round are short (no pop-up, the burst alone). The first joker of a
 * round is full, later ones short. Quick play (Fast forward or Skip) is always short, and a slap that ends the
 * round (its pop-up has `over` set) is always full.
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
 * A slap's pace. `over`: the slap's pop-up says the round or the game is over (it is always full).
 * `quick`: Fast forward or Skip is on (always short, unless `over`). Otherwise the first slap of the round is full.
 */
export function slapPace(log: readonly LogEntry[], quick: boolean, over = false): Pace {
  if (over) return 'full';
  if (quick) return 'short';
  const slaps = thisRound(log).filter((e) => e.event.type === 'slapped').length;
  return slaps <= 1 ? 'full' : 'short';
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
