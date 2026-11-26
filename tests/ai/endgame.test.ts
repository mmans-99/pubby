// 3.6.0 (CODE.md 9ay.G, 9ay.H): flush-out for Normal, and the less predictable take-cards asks.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { card, cards, position } from './position.ts';
import { flushOutCard } from '../../src/ai/moves.ts';
import { takeGateTrick, TAKE_TUNING } from '../../src/ai/moves.ts';
import type { StandardCard } from '../../src/rules/cards.ts';

// Order p1 leads (already played hearts-5), I am p2, next is p3, the one after is p4.
function flushSpot(nextKnownRank: number | null, afterVoid: boolean, mine: string[]) {
  const p = position({
    order: ['p1', 'p2', 'p3', 'p4'],
    me: 'p2',
    hands: { p1: cards('spades-2'), p2: cards(...mine), p3: cards('hearts-12'), p4: cards('clubs-3') },
    leader: 'p1',
    turn: 'p2',
    plays: [{ player: 'p1', cardId: 'hearts-5' }],
    level: 'normal',
  });
  if (nextKnownRank !== null) p.memory.known['p3'] = new Map([[`hearts-${nextKnownRank}`, card(`hearts-${nextKnownRank}`)]]);
  if (afterVoid) p.memory.voids['p4'] = new Set(['hearts']);
  const sameSuit = (p.seen.view.myHand.filter((c) => c.kind === 'standard' && c.suit === 'hearts') as StandardCard[])
    .sort((a, b) => b.rank - a.rank);
  return { p, sameSuit };
}

test('9ay.G: the next player is known to hold a higher heart and the one after is void: play under it', () => {
  const { p, sameSuit } = flushSpot(10, true, ['hearts-9', 'hearts-3']);
  assert.equal(flushOutCard(p.seen, p.memory, 5, sameSuit), 'hearts-9');
});

test('9ay.G: the cap is their lowest known higher card, so I play my highest card under it', () => {
  const { p, sameSuit } = flushSpot(7, true, ['hearts-9', 'hearts-3']);
  assert.equal(flushOutCard(p.seen, p.memory, 5, sameSuit), 'hearts-3');
});

test('9ay.G: if every card I hold is over the cap, I play my lowest', () => {
  const { p, sameSuit } = flushSpot(7, true, ['hearts-9', 'hearts-8']);
  assert.equal(flushOutCard(p.seen, p.memory, 5, sameSuit), 'hearts-8');
});

test('9ay.G: no flush when the player after is not known to be void', () => {
  const { p, sameSuit } = flushSpot(10, false, ['hearts-9', 'hearts-3']);
  assert.equal(flushOutCard(p.seen, p.memory, 5, sameSuit), undefined);
});

test('9ay.G: no flush when the next player has no known higher heart', () => {
  const { p, sameSuit } = flushSpot(null, true, ['hearts-9', 'hearts-3']);
  assert.equal(flushOutCard(p.seen, p.memory, 5, sameSuit), undefined);
});

test('9ay.H: the take-cards gate is a trick from 6 to 14, the same for a whole round, and differs between players or rounds', () => {
  const gates = new Set<number>();
  for (let round = 1; round <= 40; round++) {
    const g = takeGateTrick('p1', round);
    assert.ok(g >= TAKE_TUNING.gateFrom && g <= TAKE_TUNING.gateTo, `gate ${g} out of range`);
    assert.equal(g, takeGateTrick('p1', round), 'the same round gives the same gate');
    gates.add(g);
  }
  assert.ok(gates.size >= 4, `the gate varies across rounds (${[...gates].join(',')})`);
});

test('9ay.H: the lead bonus is 0.2 for a target with 1 or 2 cards', () => {
  assert.equal(TAKE_TUNING.leadBonus, 0.2);
});
