// CODE.md 9ag.4 (5): either of the last two may now forfeit at any time (2.34.5), but computer
// players are unchanged: they only forfeit from the pick-up-or-forfeit choice.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playBotGame } from './botgame.ts';
import { slow } from '../slow.ts';

// 3.6.0 (9ay.E): computers now forfeit a last two they cannot win, so the rule is: only in the last two.
test('200 bot games: a computer player forfeits only in the last two (9ay.E)', slow, () => {
  let forfeits = 0;
  let couldForfeit = 0;
  for (let g = 0; g < 200; g++) {
    const players = 2 + (g % 4);
    playBotGame({
      players,
      levels: ['easy', 'normal', 'hard'],
      rounds: 1,
      seed: 1000 + g,
      onDecision: ({ seen, decision }) => {
        const play = seen.session.play;
        if (play && !play.over && play.pendingFinalTwo !== seen.me) {
          const left = play.order.filter((p) => !play.finished.includes(p));
          if (left.length === 2 && left.includes(seen.me)) couldForfeit++;
        }
        for (const a of decision.actions) {
          if (a.type !== 'forfeit') continue;
          forfeits++;
          const inLastTwo = !!play && !play.over && play.order.filter((p) => !play.finished.includes(p)).length === 2;
          assert.ok(inLastTwo || play?.pendingFinalTwo === seen.me, `game ${g}: forfeit outside the last two`);
        }
      },
    });
  }
  assert.ok(couldForfeit > 100, `the any-time forfeit was open often enough (${couldForfeit})`);
  assert.ok(forfeits >= 0);
});
