// CODE.md 9at.3 step 3 (3.4.0): the situation scale from public counts and scores.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { situationOf, SITUATION_TUNING } from '../../src/ai/situation.ts';
import type { AiSeen } from '../../src/ai/seen.ts';

/** A fake view: only what situation.ts reads (public counts and scores). */
function seenWith(me: string, counts: Record<string, number>, scores: Record<string, number>): AiSeen {
  const order = Object.keys(counts);
  return {
    me,
    session: { order, scores } as never,
    view: { players: order.map((id) => ({ id, cardCount: counts[id] ?? 0 })) } as never,
    events: [],
  } as AiSeen;
}

test('holding the most cards of the players left (and well above their average) plays safer', () => {
  const s = seenWith('a', { a: 8, b: 2, c: 3 }, { a: 20, b: 10, c: 25 });
  const sit = situationOf(s);
  assert.equal(sit.round, 'most');
  assert.equal(sit.scale, SITUATION_TUNING.crowded);
});

test('holding the fewest of the players left (and at most half their average) takes more risk', () => {
  const s = seenWith('a', { a: 1, b: 5, c: 6 }, { a: 20, b: 10, c: 25 });
  const sit = situationOf(s);
  assert.equal(sit.round, 'fewest');
  assert.equal(sit.scale, SITUATION_TUNING.sparse);
});

test('a middling hand gives no round reason', () => {
  const sit = situationOf(seenWith('a', { a: 4, b: 4, c: 4 }, { a: 20, b: 10, c: 25 }));
  assert.equal(sit.round, null);
  assert.equal(sit.scale, 1);
});

test('near the bottom of the game takes a little more risk; well ahead plays a little safer', () => {
  const near = situationOf(seenWith('a', { a: 3, b: 3 }, { a: 10, b: 40 }));
  assert.equal(near.game, 'worst');
  assert.equal(near.scale, SITUATION_TUNING.worst);
  const ahead = situationOf(seenWith('a', { a: 3, b: 3 }, { a: 50, b: 40 }));
  assert.equal(ahead.game, 'leading');
  assert.equal(ahead.scale, SITUATION_TUNING.leading);
});

test('the product is clamped to the bounds', () => {
  // Crowded (1.2) and near the bottom (1.1) would be 1.32: clamped to the maximum.
  // (Scores 10 and 40: I am at the bottom, so the game factor applies.)
  const high = situationOf(seenWith('a', { a: 9, b: 1, c: 1 }, { a: 10, b: 40, c: 40 }));
  assert.equal(high.scale, SITUATION_TUNING.max);
  assert.ok(high.scale <= SITUATION_TUNING.max && high.scale >= SITUATION_TUNING.min);
});
