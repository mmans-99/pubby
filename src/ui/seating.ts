/**
 * 9bd.A (3.8.0): the two random-seats switches for the setup screens (one-phone, single player, Nearby and
 * Online lobbies). Shown for 3 or more players only. Turning one on turns the other off.
 */

import { h, type Child } from './dom.ts';
import { SEATING_MIN_PLAYERS, effectiveSeating, seatingFromSwitch, seatingNote } from '../session/seating.ts';
import type { SeatingMode } from '../session/types.ts';

/** The two switches, or nothing for fewer than 3 players. */
export function seatingSwitches(mode: SeatingMode, players: number, change: (next: SeatingMode) => void): Child {
  if (players < SEATING_MIN_PLAYERS) return null;
  const current = effectiveSeating(mode, players);
  return [
    seatingToggle('Random seats each game', 'game', current, change, 'Seats are drawn once, when the game starts.'),
    seatingToggle('Random seats each round', 'round', current, change, 'Seats are drawn again at the start of every round.'),
  ];
}

function seatingToggle(label: string, which: 'game' | 'round', current: SeatingMode, change: (next: SeatingMode) => void, sub: string): HTMLElement {
  return h('label', { class: 'toggle' },
    h('input', {
      type: 'checkbox', checked: current === which,
      onchange: (e: Event) => change(seatingFromSwitch(current, which, (e.target as HTMLInputElement).checked)),
    }),
    h('span', { class: 'toggle-ui', 'aria-hidden': 'true' }),
    h('span', { class: 'grow' }, label, h('span', { class: 'muted small block' }, sub)),
  );
}

/** The line that replaces the ▲▼ arrows while a switch is on (9bd.A.3). Null when the arrows show. */
export function seatingNoteLine(mode: SeatingMode, players: number): HTMLElement | null {
  const note = seatingNote(effectiveSeating(mode, players));
  return note ? h('p', { class: 'muted small' }, note) : null;
}
