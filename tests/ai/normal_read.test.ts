// CODE.md 9at.3 step 1 (3.4.0): Normal reads the table through weighted deals (eval.ts W functions).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newMemory } from '../../src/ai/memory.ts';
import { pAnyHigherW, pHigherW, pVoidW, leadRiskW } from '../../src/ai/eval.ts';
import { BEATEN_TUNING } from '../../src/ai/moves.ts';
import type { Weighted } from '../../src/ai/read.ts';
import type { PlayerId } from '../../src/session/types.ts';
import { standard } from './position.ts';
import type { Card } from '../../src/rules/cards.ts';

const deals = (rows: Record<string, string[]>[]): Record<PlayerId, Card[]>[] =>
  rows.map((row) => Object.fromEntries(Object.entries(row).map(([p, ids]) => [p, ids.map((id) => standard(id))]))) as never;

test('pHigherW is the weighted share of deals where the player holds a higher card of the suit', () => {
  // Deal 0 (weight 3): b holds spades-13. Deal 1 (weight 1): b holds only hearts.
  const w: Weighted = { deals: deals([{ b: ['spades-13'] }, { b: ['hearts-2'] }]), weights: [3, 1] };
  assert.equal(pHigherW(w, 'b', 'spades', 10), 0.75);
  assert.equal(pHigherW(w, 'b', 'spades', 13), 0);
  assert.equal(pHigherW(w, 'b', 'hearts', 1), 0.25);
});

test('3.4.1 "will be beaten" fires when a later player surely holds a card above my highest of the suit', () => {
  // I hold hearts-10 as my highest heart. Player b (still to play) holds hearts-12 in every deal.
  const w: Weighted = { deals: deals([{ b: ['hearts-12'] }, { b: ['hearts-11'] }]), weights: [1, 1] };
  const share = pAnyHigherW(w, ['b'], 'hearts', 10);
  assert.equal(share, 1);
  assert.ok(share > BEATEN_TUNING.sureAt, 'the dump rule fires');
});

test('3.4.1 "will be beaten" does not fire when a later player only beats the current top, not my highest', () => {
  // I hold hearts-13 (my highest). The current top is hearts-9. Player b holds hearts-12 in every deal:
  // above the current top (9), but not above my 13, so the trick is not beaten by a card I cannot answer.
  const w: Weighted = { deals: deals([{ b: ['hearts-12'] }, { b: ['hearts-11'] }]), weights: [1, 1] };
  assert.equal(pAnyHigherW(w, ['b'], 'hearts', 13), 0);
  assert.ok(!(pAnyHigherW(w, ['b'], 'hearts', 13) > BEATEN_TUNING.sureAt), 'the dump rule does not fire');
});

test('3.4.1 "will be beaten" is one joint figure over all players still to play, not per player', () => {
  // Deal 0 (weight 1): b holds hearts-12. Deal 1 (weight 1): c holds hearts-14 (ace), b holds nothing.
  // Each player alone is above 10 in half the deals; together they are above 10 in every deal.
  const w: Weighted = { deals: deals([{ b: ['hearts-12'], c: ['hearts-2'] }, { b: ['hearts-3'], c: ['hearts-14'] }]), weights: [1, 1] };
  assert.equal(pAnyHigherW(w, ['b'], 'hearts', 10), 0.5);
  assert.equal(pAnyHigherW(w, ['c'], 'hearts', 10), 0.5);
  assert.equal(pAnyHigherW(w, ['b', 'c'], 'hearts', 10), 1);
});

test('pVoidW follows the known facts first: a known card means no void, a slap means a void', () => {
  const m = newMemory('a', 'normal', ['a', 'b', 'c']);
  m.known.b = new Map([['spades-2', standard('spades-2')]]);
  m.voids.c = new Set(['hearts']);
  const w: Weighted = { deals: deals([{ b: ['clubs-2'], c: ['clubs-3'] }, { b: ['hearts-2'], c: ['spades-4'] }]), weights: [1, 1] };
  const seen = {} as never;
  assert.equal(pVoidW(m, seen, w, 'b', 'spades'), 0);
  assert.equal(pVoidW(m, seen, w, 'c', 'hearts'), 1);
  // Clubs: b holds clubs in deal 0 only, so half the weight has no clubs.
  assert.equal(pVoidW(m, seen, w, 'b', 'clubs'), 0.5);
});

test('leadRiskW combines the weighted voids of the other players', () => {
  const m = newMemory('a', 'normal', ['a', 'b', 'c']);
  const w: Weighted = { deals: deals([{ b: ['clubs-2'], c: ['clubs-3'] }, { b: ['hearts-2'], c: ['clubs-4'] }]), weights: [1, 1] };
  // b is void in clubs half the time, c never: 1 - (1 - 0.5) * (1 - 0) = 0.5.
  const seen = { view: { players: [{ id: 'b', cardCount: 1 }, { id: 'c', cardCount: 1 }] } } as never;
  assert.equal(leadRiskW(m, seen, w, 'clubs'), 0.5);
});
