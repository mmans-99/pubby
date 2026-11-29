// 3.6.0 (CODE.md 9ay.D): computers pick up the waste pile in the final two when rollouts say they go out first.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seededRng } from '../../src/rules/rng.ts';
import { chooseFinalTwo, FINAL_TWO_TUNING } from '../../src/ai/moves.ts';
import { pickUpShare } from '../../src/ai/search.ts';
import { cards, position } from './position.ts';

function finalTwo(level: 'easy' | 'normal' | 'hard', pile: number, personality: 'counter' | 'careful' | 'reckless' = 'counter') {
  const waste = cards(...Array.from({ length: pile }, (_, i) => (['hearts', 'clubs', 'spades', 'diamonds'][i % 4] + '-' + ((i % 12) + 2))));
  return position({
    order: ['p1', 'p2'],
    me: 'p1',
    hands: { p1: cards('hearts-14'), p2: cards('clubs-3', 'clubs-4', 'diamonds-2') },
    leader: 'p1',
    turn: 'p1',
    waste,
    pendingFinalTwo: 'p1',
    level,
    personality,
  });
}

test('9ay.D: Easy keeps the pile-size rule (a small pile is always picked up)', () => {
  const p = finalTwo('easy', 5);
  const a = chooseFinalTwo(p.seen, p.persona, seededRng(1), p.memory);
  assert.equal(a.type, 'pickUpWastePile');
});

test('9ay.D: Easy keeps the pile-size rule (a big pile is always forfeited)', () => {
  const p = finalTwo('easy', 30);
  const a = chooseFinalTwo(p.seen, p.persona, seededRng(1), p.memory);
  assert.equal(a.type, 'forfeit');
});

test('9ay.D: Normal and Hard give the same answer for the same seed (deterministic)', () => {
  for (const level of ['normal', 'hard'] as const) {
    const p = finalTwo(level, 20);
    const a = chooseFinalTwo(p.seen, p.persona, seededRng(7), p.memory);
    const b = chooseFinalTwo(p.seen, p.persona, seededRng(7), p.memory);
    assert.deepEqual(a, b);
    assert.ok(a.type === 'pickUpWastePile' || a.type === 'forfeit');
  }
});

test('9ay.D: the share of imagined rounds I go out first is a fraction, or null with no deals', () => {
  const p = finalTwo('hard', 20);
  const share = pickUpShare(p.seen, p.memory, seededRng(3), FINAL_TWO_TUNING.hardSamples);
  assert.ok(share === null || (share >= 0 && share <= 1), `share ${share}`);
});

test('9ay.D: the bars are the 9ay.D numbers (Normal 0.40, Hard 0.35; careful +0.05, reckless -0.08)', () => {
  assert.equal(FINAL_TWO_TUNING.pickUp.normal, 0.4);
  assert.equal(FINAL_TWO_TUNING.pickUp.hard, 0.35);
  assert.equal(FINAL_TWO_TUNING.shift.careful, 0.05);
  assert.equal(FINAL_TWO_TUNING.shift.reckless, -0.08);
  assert.equal(FINAL_TWO_TUNING.normalSamples, 30);
  assert.equal(FINAL_TWO_TUNING.hardSamples, 60);
});

test('9ay.D/E: roundWins compares me with the other player still in, not the first other seat (3.6.0 bug)', async () => {
  const { roundWins } = await import('../../src/ai/search.ts');
  const p = position({
    order: ['p1', 'p2', 'p3', 'p4'],
    me: 'p1',
    hands: { p1: cards('hearts-2'), p2: [], p3: cards('hearts-9', 'clubs-4', 'clubs-5'), p4: [] },
    leader: 'p1',
    turn: 'p1',
  });
  const st = p.session.play!;
  // p2 and p4 are already out; I lead my last card, p3 follows higher: I go out and p3 is last.
  const start = { ...st, finished: ['p2', 'p4'], trick: { ...st.trick, participants: ['p1', 'p3'] } };
  assert.equal(roundWins(start as typeof st, 'p1'), true);
  assert.equal(roundWins(start as typeof st, 'p3'), false);
});

import { chooseLastTwoForfeit, lockedLastTwo } from '../../src/ai/moves.ts';
import { standard } from './position.ts';

function lastTwo(level: 'easy' | 'normal' | 'hard', mine: string[], oppVoid: string[]) {
  const p = position({
    order: ['p1', 'p2'],
    me: 'p1',
    hands: { p1: cards(...mine), p2: cards('spades-5', 'spades-6', 'spades-7') },
    leader: 'p1',
    turn: 'p1',
    level,
  });
  p.memory.voids['p2'] = new Set(oppVoid as never[]);
  return p;
}

test('9ay.E: the lock holds when I lead and the other player is known void in every suit I hold', () => {
  const p = lastTwo('normal', ['hearts-4', 'clubs-9'], ['hearts', 'clubs']);
  assert.equal(lockedLastTwo(p.seen, p.memory), true);
});

test('9ay.E: no lock with a suit they may still hold, or with a joker to escape', () => {
  const a = lastTwo('normal', ['hearts-4', 'clubs-9'], ['hearts']);
  assert.equal(lockedLastTwo(a.seen, a.memory), false);
  const b = lastTwo('normal', ['hearts-4', 'joker-1'], ['hearts']);
  assert.equal(lockedLastTwo(b.seen, b.memory), false);
});

/** 9bc.C (3.7.2): a last two that is proven lost: every other standard card has been seen played away. */
function provenEnd(level: 'easy' | 'normal' | 'hard', mine: string[], opp: string[]) {
  const all: string[] = [];
  for (const suit of ['clubs', 'diamonds', 'hearts', 'spades'] as const) for (let r = 2; r <= 14; r++) all.push(`${suit}-${r}`);
  const used = new Set([...mine, ...opp]);
  const away = all.filter((id) => !used.has(id));
  const events = [
    { type: 'roundStarted', round: 1, dealer: 'p1', ultimate: false },
    ...away.flatMap((id) => [
      { type: 'cardPlayed', player: 'p2', card: standard(id) },
      { type: 'trickResolved' },
    ]),
  ] as never[];
  return position({
    order: ['p1', 'p2'],
    me: 'p1',
    hands: { p1: cards(...mine), p2: cards(...opp) },
    leader: 'p1',
    turn: 'p1',
    waste: away.map((id) => standard(id)),
    events,
    level,
  });
}

test('9bc.C: Normal and Hard forfeit a proven-lost last two with chance 0.7; Easy never', () => {
  const n = provenEnd('normal', ['hearts-14', 'hearts-13'], ['spades-2']);
  assert.equal(chooseLastTwoForfeit(n.seen, n.memory, n.persona, () => 0.1)?.type, 'forfeit');
  assert.equal(chooseLastTwoForfeit(n.seen, n.memory, n.persona, () => 0.9), null);
  const h = provenEnd('hard', ['hearts-14', 'hearts-13'], ['spades-2']);
  assert.equal(chooseLastTwoForfeit(h.seen, h.memory, h.persona, () => 0.1)?.type, 'forfeit');
  const e = provenEnd('easy', ['hearts-14', 'hearts-13'], ['spades-2']);
  assert.equal(chooseLastTwoForfeit(e.seen, e.memory, e.persona, () => 0), null);
});

test('9ay.E: Hard does not forfeit a last two that is not locked (I lead my one low card)', () => {
  const h = lastTwo('hard', ['spades-2'], []);
  assert.equal(chooseLastTwoForfeit(h.seen, h.memory, h.persona, seededRng(5)), null);
});
