// CODE.md 9ag.4 (5): either of the last two may now forfeit at any time (2.34.5), but computer
// players are unchanged: they only forfeit from the pick-up-or-forfeit choice.
//
// CODE.md 9bh.B.3 (3.8.0 checks): the games come from the shared set in tests/ai/sharedgames.ts, played once
// per run and checked as they are played, so this file does not play its own games.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sharedBotGames } from './sharedgames.ts';
import { slow } from '../slow.ts';

// 3.6.0 (9ay.E): computers now forfeit a last two they cannot win, so the rule is: only in the last two.
test('bot games: a computer player forfeits only in the last two (9ay.E)', slow, () => {
  const games = sharedBotGames().forfeit;
  let couldForfeit = 0;
  for (const g of games) {
    assert.deepEqual(g.forfeitViolations, [], `forfeit outside the last two (${g.players} players, seed ${g.seed})`);
    couldForfeit += g.couldForfeit;
  }
  assert.ok(couldForfeit > 20, `the any-time forfeit was open often enough (${couldForfeit})`);
});
