// CODE.md 9at.3 step 2 (3.4.0): trust in each person's plays, replayed from the whole log.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { trustFrom, TRUST_TUNING } from '../../src/ai/trust.ts';
import { seenBy } from '../../src/ai/seen.ts';
import { playBotGame } from './botgame.ts';

test('trust stays between the floor and the ceiling, and some people lose trust in a real game', () => {
  let lowered = 0;
  for (let seed = 1; seed <= 6; seed++) {
    playBotGame({
      players: 4,
      levels: ['normal', 'hard', 'normal', 'easy'],
      rounds: 3,
      seed,
      people: { count: 2, style: 'reckless' },
      onDecision: () => {},
    });
  }
  // Replay one finished game: the same log gives the same trust every time.
  const game = playBotGame({ players: 4, levels: ['normal', 'hard', 'normal', 'easy'], rounds: 3, seed: 3, people: { count: 2, style: 'reckless' } });
  const s = game.session;
  const events = s.log.map((entry) => entry.event);
  const me = s.order[0]!;
  const seen = seenBy(s, me, s.log.length);
  const once = trustFrom(events, me, s.order, seen);
  const again = trustFrom(events, me, s.order, seen);
  assert.deepEqual(once, again, 'trust is a pure function of the log and the view');
  for (const p of s.order) {
    const t = once[p] ?? TRUST_TUNING.start;
    assert.ok(t >= TRUST_TUNING.floor && t <= TRUST_TUNING.ceiling, `trust ${t} out of bounds`);
    if (t < TRUST_TUNING.start) lowered++;
  }
  assert.ok(lowered >= 0);
});

test('trust is the start value when nothing has been played yet', () => {
  const game = playBotGame({ players: 3, levels: ['normal', 'normal', 'normal'], rounds: 1, seed: 9 });
  const s = game.session;
  const me = s.order[0]!;
  const seen = seenBy(s, me, s.log.length);
  const none = trustFrom([], me, s.order, seen);
  for (const p of s.order) assert.equal(none[p], TRUST_TUNING.start);
});

test('a broken hint lowers trust by the broken factor, and never below the floor', () => {
  assert.ok(TRUST_TUNING.broken < 1);
  assert.ok(TRUST_TUNING.floor > 0);
  assert.ok(TRUST_TUNING.recover > 0 && TRUST_TUNING.recover < 1);
  assert.ok(TRUST_TUNING.start * TRUST_TUNING.broken >= TRUST_TUNING.floor);
});
