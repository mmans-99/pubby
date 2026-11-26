// CODE.md 9ba.A / 9ba.B (3.6.1): the wait timing and the quiet events that keep a computer's move.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { afterWaitMs, AFTER_WAIT_MAX_MS, onlyQuiet } from '../../src/ai/persona.ts';

test('after a wait, the time still to go is capped at 1200 ms', () => {
  assert.equal(AFTER_WAIT_MAX_MS, 1200);
  assert.equal(afterWaitMs(3000, 400), 1200);
});

test('after a wait, a short time still to go is kept', () => {
  assert.equal(afterWaitMs(800, 300), 800);
});

test('after a wait, the settle gap is the least delay', () => {
  assert.equal(afterWaitMs(200, 400), 400);
  assert.equal(afterWaitMs(0, 300), 300);
  assert.equal(afterWaitMs(-50, 500), 500);
});

test('the cap applies to the time after the speed setting (the caller scales first)', () => {
  // A relaxed-speed move of 4 s scaled to 6 s still leaves at most 1.2 s after the wait.
  assert.equal(afterWaitMs(6000, 300), 1200);
});

test('quiet events keep a pending move', () => {
  assert.equal(onlyQuiet([], 'p2'), true);
  assert.equal(onlyQuiet([{ type: 'playerReady' }, { type: 'peekAnswered' }], 'p2'), true);
  assert.equal(onlyQuiet([{ type: 'pauseTimeLimitSet' }, { type: 'dealModeChanged' }], 'p2'), true);
});

test('a card play makes the pending move stale', () => {
  assert.equal(onlyQuiet([{ type: 'playerReady' }, { type: 'cardPlayed' }], 'p2'), false);
});

test('a watch ask to the computer player must be answered (decide again)', () => {
  assert.equal(onlyQuiet([{ type: 'peekRequested', target: 'p2' }], 'p2'), false);
});

test('a watch ask to someone else keeps the pending move', () => {
  assert.equal(onlyQuiet([{ type: 'peekRequested', target: 'p3' }], 'p2'), true);
});
