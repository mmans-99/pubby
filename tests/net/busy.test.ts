// CODE.md 9ba.C (3.6.1): a phone busy for more than 8 s stops holding the game (the hourglass stays).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { anyoneBusy, BUSY_STUCK_MS, isBusyPlayer, setBusyPlayers, setPendingPlayers } from '../../src/net/busy.ts';

function reset(): void {
  setPendingPlayers([]);
  setBusyPlayers([], 0);
}

test('a phone busy for 7.9 s still holds the game', () => {
  reset();
  assert.equal(BUSY_STUCK_MS, 8000);
  setBusyPlayers(['p1'], 0);
  assert.equal(anyoneBusy(7900), true);
});

test('a phone busy for 8.1 s no longer holds the game', () => {
  reset();
  setBusyPlayers(['p1'], 0);
  assert.equal(anyoneBusy(8100), false);
});

test('a phone that is busy, then free, then busy again restarts the clock', () => {
  reset();
  setBusyPlayers(['p1'], 0);
  setBusyPlayers([], 1000);
  setBusyPlayers(['p1'], 5000);
  assert.equal(anyoneBusy(12000), true);
  assert.equal(anyoneBusy(13100), false);
});

test('only the stuck phone is ignored; it keeps its hourglass', () => {
  reset();
  setBusyPlayers(['p1'], 0);
  setBusyPlayers(['p1', 'p2'], 5000); // p1 keeps its old start time
  assert.equal(anyoneBusy(9000), true); // p2 has been busy 4 s
  assert.equal(anyoneBusy(13500), false); // p2 is at 8.5 s, p1 at 13.5 s: both stuck
  assert.equal(isBusyPlayer('p1'), true);
});

test('the host waiting for a phone to answer still holds the game', () => {
  reset();
  setPendingPlayers(['p3']);
  assert.equal(anyoneBusy(60000), true);
  setPendingPlayers([]);
});
