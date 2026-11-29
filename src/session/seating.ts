/**
 * 9bd.A (3.8.0): the random-seats setting. Pure: no DOM. The screens (ui/seating.ts) and the lobby
 * messages (net/lobby.ts) both read it through these functions, so every phone agrees.
 */

import type { SeatingMode } from './types.ts';

/** Seats are only drawn for 3 or more players: with 2 players every seating is the same table. */
export const SEATING_MIN_PLAYERS = 3;

/** The switch for 'game' or 'round': turning one on turns the other off; turning it off gives 'host'. */
export function seatingFromSwitch(current: SeatingMode, which: 'game' | 'round', on: boolean): SeatingMode {
  if (!on) return current === which ? 'host' : current;
  return which;
}

/** What a stored or received value means. Anything unknown (including saves from before 3.8.0) is 'host'. */
export function readSeating(v: unknown): SeatingMode {
  return v === 'game' || v === 'round' ? v : 'host';
}

/** The mode that really applies for `players` seats: 'host' below 3 players. */
export function effectiveSeating(mode: SeatingMode | undefined, players: number): SeatingMode {
  return players >= SEATING_MIN_PLAYERS ? readSeating(mode) : 'host';
}

/** 9bd.A.3: the line shown in place of the arrows while a random-seats switch is on. Null for 'host'. */
export function seatingNote(mode: SeatingMode): string | null {
  if (mode === 'game') return 'Seats are drawn when the game starts';
  if (mode === 'round') return 'Seats are drawn again every round';
  return null;
}

/** The settings line for the lobby (read-only on joining phones). */
export function seatingLine(mode: SeatingMode | undefined): string {
  const m = readSeating(mode);
  if (m === 'game') return 'Random seats each game';
  if (m === 'round') return 'Random seats each round';
  return 'Seats as set by the host';
}
