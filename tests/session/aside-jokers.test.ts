// 3.3.2 (CODE.md 9ay.B): a joker set aside with the last normal card still counts for its player
// (the table and the computers see the same number), and it is shown to the owner only.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seededRng } from '../../src/rules/rng.ts';
import { playerView } from '../../src/session/view.ts';
import { applyAction } from '../../src/session/session.ts';
import type { Rng } from '../../src/rules/rng.ts';
import { start, step } from './helpers.ts';

function playingSession(seed: number) {
  const rng = seededRng(seed);
  let s = start(3, rng);
  for (let i = 0; i < 5000 && s.phase !== 'playing'; i++) s = step(s, rng);
  return { rng, s };
}

test('a set-aside joker is counted for its player and shown only to them', () => {
  const { s } = playingSession(7);
  const play = s.play!;
  const p = play.order[0]!;
  const joker = { kind: 'joker' as const, id: 'joker-test-1' };
  // The view reads the session's hands during play; a real move keeps both copies in step.
  const withAside = {
    ...s,
    hands: { ...s.hands, [p]: [] },
    play: { ...play, hands: { ...play.hands, [p]: [] }, asideJokers: { [p]: [joker] } },
  };
  assert.equal(playerView(s, p).myCount, playerView(s, p).myHand.length, 'no aside jokers: count is the hand');
  assert.equal(playerView(withAside, p).myCount, 1, 'owner counts the aside joker');
  assert.deepEqual(playerView(withAside, p).myAside.map((c) => c.id), ['joker-test-1']);
  assert.equal(playerView(withAside, p).myHand.length, 0, 'the hand itself stays empty');
  const other = play.order.find((x) => x !== p)!;
  assert.equal(playerView(withAside, other).myAside.length, 0, 'nobody else sees my aside joker');
  const seen = playerView(withAside, other).players.find((x) => x.id === p)!;
  assert.equal(seen.cardCount, 1, 'the table counts it as a card');
});

test('no Deal again in the Ultimate Round: the view hides it and the vote is refused', () => {
  const rng = seededRng(11);
  let s = start(3, rng);
  for (let i = 0; i < 5000 && s.phase !== 'reshuffle'; i++) s = step(s, rng);
  assert.equal(s.phase, 'reshuffle');
  const normal = playerView(s, s.hostId);
  assert.equal(normal.canCallReshuffle, true, 'a normal round can still call Deal again');
  const ultimate = { ...s, ultimateRound: true };
  assert.equal(playerView(ultimate, s.hostId).canCallReshuffle, false);
  assert.throws(() => applyVote(ultimate, rng), /No Deal again in the Ultimate Round/);
});

test('no hidden swap in the Ultimate Round: the round goes on without a swap phase', () => {
  for (const n of [2, 3]) {
    const rng = seededRng(20 + n);
    let s = { ...start(n, rng), ultimateRound: true };
    for (let i = 0; i < 5000 && s.phase !== 'reshuffle'; i++) s = step({ ...s, ultimateRound: true }, rng);
    assert.equal(s.phase, 'reshuffle');
    const after = applyStart(s, rng);
    assert.notEqual(after.phase, 'swap', `n=${n}: no swap phase in the Ultimate Round`);
  }
});

function applyVote(s: ReturnType<typeof start>, rng: Rng) {
  return applyAction(s, { type: 'callVote', by: s.hostId, kind: 'reshuffle' }, rng).session;
}
function applyStart(s: ReturnType<typeof start>, rng: Rng) {
  return applyAction(s, { type: 'startRound', by: s.hostId }, rng).session;
}
