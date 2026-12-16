/**
 * 9bw.V item 3 (5.2.1): the order of the end of a round's last trick, as a pure function. game.ts asks it which end
 * comes next; the order is: the trick on the felt (its hold, or its slap scene) → 'last' (the pop-ups of the batch up to
 * and including the round-end one, over the table, with last place's scene) → 'win' (the winner over the table, when
 * the game is over) → 'tap' ("Tap to see the results"). Quick play (Fast forward, Skip, a joining phone whose host
 * skips) has no tap: 'done' follows by itself. 'done' and 'tap' stay where they are.
 */

export type FinalEnd = 'none' | 'last' | 'win' | 'tap' | 'done';

export interface FinalStageIn {
  /** The round-end pop-up of the batch is still in the pop-up queue (it is shown, or waits its turn). */
  popupsLeft: boolean;
  /** The winner's scene is still to play (the game is over and the scene has not started). */
  winnerPending: boolean;
  /** Fast forward, Skip or a host's skip is running: no tap. */
  quick: boolean;
}

/** After 'last' or 'none' with no pop-ups left: the winner's scene if one is pending, then the tap (or no tap, when quick). */
function afterLast(o: FinalStageIn): FinalEnd {
  if (o.winnerPending) return 'win';
  return o.quick ? 'done' : 'tap';
}

/** The stage that follows `cur`. Returns `cur` while it still has something to show. */
export function nextFinalEnd(cur: FinalEnd, o: FinalStageIn): FinalEnd {
  if (cur === 'tap' || cur === 'done') return cur;
  if (cur === 'win') return afterLast(o);
  if (o.popupsLeft) return 'last';
  return afterLast(o);
}
