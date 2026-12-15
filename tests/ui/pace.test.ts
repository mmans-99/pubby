/** 9bw.D (5.1.0, CODE.md 9bw): full or short slaps and jokers, from the session log. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { slapPace, jokerPace, trickNumberOf } from '../../src/ui/fx/pace.ts';
import type { LogEntry, SessionEvent } from '../../src/session/types.ts';

const entry = (event: SessionEvent): LogEntry => ({ round: 1, ultimate: false, event });
const started = entry({ type: 'roundStarted', round: 1, dealer: 'p1', ultimate: false } as SessionEvent);
const slap = entry({ type: 'slapped', slapper: 'p1', slapped: 'p2', cardsPickedUp: 3 } as SessionEvent);
const joker = entry({ type: 'jokerPlayed', player: 'p1', asLeader: false } as SessionEvent);
const resolved = entry({ type: 'trickResolved' } as SessionEvent);

test('the first slap of a round is full, the next ones short', () => {
  assert.equal(slapPace([started, slap], false), 'full');
  assert.equal(slapPace([started, slap, resolved, slap], false), 'short');
  assert.equal(slapPace([started, slap, slap, slap], false), 'short');
});

test('a new round starts the count again', () => {
  assert.equal(slapPace([started, slap, slap, started, slap], false), 'full');
});

test('a slap that ends the round or the game is always full', () => {
  assert.equal(slapPace([started, slap, slap], false, true), 'full');
  assert.equal(slapPace([started, slap, slap], true, true), 'full');
});

test('quick play (Fast forward or Skip) makes a slap short', () => {
  assert.equal(slapPace([started, slap], true), 'short');
});

test('the first joker of a round is full, the next ones short', () => {
  assert.equal(jokerPace([started, joker], false), 'full');
  assert.equal(jokerPace([started, joker, joker], false), 'short');
  assert.equal(jokerPace([started, joker], true), 'short');
});

test('jokers are counted apart from slaps', () => {
  assert.equal(jokerPace([started, slap, slap, joker], false), 'full');
  assert.equal(slapPace([started, joker, joker, slap], false), 'full');
});

test('the trick number counts resolved tricks of this round only', () => {
  assert.equal(trickNumberOf([started, resolved, resolved]), 2);
  assert.equal(trickNumberOf([started, resolved, started, resolved]), 1);
  assert.equal(trickNumberOf([]), 0);
});
