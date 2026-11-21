/**
 * 9ar.6 (5): "Out so far" for the Stats sheet's "This round" part: who went out of this round, first to last,
 * from the public log only ("Out so far: 1st Amy, 2nd Ben"). Null when nobody is out yet. Kept apart from stats.ts
 * (which loads content files at build time) so that a unit test can call it.
 */

import type { Session } from '../session/types.ts';

const ordinal = (n: number): string => {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  return `${n}${['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
};

export function outSoFarLine(s: Session): string | null {
  const outs = s.log
    .filter((e) => e.round === s.round && !e.ultimate && e.event.type === 'playerOut')
    .map((e) => e.event)
    .filter((e): e is Extract<typeof e, { type: 'playerOut' }> => e.type === 'playerOut')
    .sort((a, b) => a.place - b.place);
  if (!outs.length) return null;
  const name = (id: string): string => s.players.find((p) => p.id === id)?.sessionName ?? id;
  return `Out so far: ${outs.map((o) => `${ordinal(o.place)} ${name(o.player)}`).join(', ')}`;
}
