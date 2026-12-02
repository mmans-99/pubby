// CODE.md 9m.9 (seen.test.ts): over whole games at 2 to 8 players, a computer
// player's view holds no card but its own, and the only events that carry a
// card are cardPlayed (face up on the table).
//
// CODE.md 9bh.B.3 (3.8.0 checks): the whole games come from the shared set in tests/ai/sharedgames.ts, where
// every decision is checked as it is played.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seenBy } from '../../src/ai/seen.ts';
import { playBotGame } from './botgame.ts';
import { sharedBotGames } from './sharedgames.ts';
import { slow } from '../slow.ts';

test('a computer player never receives a card but its own, in whole games at 2, 3, 5 and 8 players', slow, () => {
  for (const n of [2, 3, 5, 8]) {
    const games = sharedBotGames().legal.filter((g) => g.players === n);
    let checks = 0;
    for (const g of games) {
      assert.deepEqual(g.seenViolations, [], `${n} players: a computer player saw a card it should not`);
      checks += g.seenChecks;
    }
    assert.ok(checks > 50, `${n} players: too few decisions checked (${checks})`);
  }
});

test('the only public events that carry a card are cardPlayed', slow, () => {
  for (const g of sharedBotGames().legal) {
    assert.deepEqual(g.cardEventViolations, [], `${g.players} players: an event carries a card but is not cardPlayed`);
  }
});

test('a computer player sees every event since its last look, and only those', () => {
  const result = playBotGame({ players: 3, levels: ['normal'], rounds: 1, seed: 77 });
  const first = seenBy(result.session, 'p1', 0).events;
  assert.equal(first.length, result.session.log.length);
  const rest = seenBy(result.session, 'p1', 5).events;
  assert.equal(rest.length, result.session.log.length - 5);
  assert.deepEqual(rest, first.slice(5));
});
