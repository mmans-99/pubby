/** Reading the table (CODE.md 9at.2 and 9av.A, 3.3.0). Pure: no browser. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isStandard, type Card, type StandardCard } from '../../src/rules/cards.ts';
import { seededRng } from '../../src/rules/rng.ts';
import { newMemory, remember, type Memory, type PlayNote } from '../../src/ai/memory.ts';
import { hintsFrom, weightOf, weightedDeals, breaksOf, READ_TUNING, type Hint } from '../../src/ai/read.ts';
import { sampleDeals } from '../../src/ai/sample.ts';
import { position, standard, cards } from './position.ts';
import type { PlayerId, SessionEvent } from '../../src/session/types.ts';

/** A note by hand, so a rule can be tested on its own. */
function note(over: Partial<PlayNote> & Pick<PlayNote, 'player' | 'card'>): PlayNote {
  return {
    trick: 0,
    lead: false,
    position: 1,
    topBefore: 0,
    slapRiskAfter: 0,
    lastToPlay: false,
    sameSuit: true,
    seq: 1,
    ...over,
  };
}

function withHistory(notes: PlayNote[]): Memory {
  const m = newMemory('me', 'hard', ['me', 'a', 'b']);
  m.history = notes;
  return m;
}

const std = (id: string): StandardCard => standard(id);

test('rule 1: a low lead while the lead was safe says nothing above that rank is held', () => {
  const m = withHistory([note({ player: 'a', card: std('clubs-3'), lead: true, slapRiskAfter: 0.05 })]);
  assert.deepEqual(hintsFrom(m), [{ player: 'a', suit: 'clubs', kind: 'above', above: 3, strength: 0.8, trick: 0, seq: 1 }]);
});

test('rule 1 does not fire when the lead was risky', () => {
  const m = withHistory([note({ player: 'a', card: std('clubs-3'), lead: true, slapRiskAfter: 0.4 })]);
  assert.deepEqual(hintsFrom(m), []);
});

test('rule 2/3: a card under the top when going over was safe (0.7 when last, 0.6 when only slap-safe)', () => {
  const last = withHistory([note({ player: 'a', card: std('hearts-6'), topBefore: 10, lastToPlay: true, slapRiskAfter: 0 })]);
  assert.equal(hintsFrom(last)[0]?.strength, 0.7);
  const safe = withHistory([note({ player: 'a', card: std('hearts-6'), topBefore: 10, slapRiskAfter: 0.2 })]);
  assert.equal(hintsFrom(safe)[0]?.strength, 0.6);
  assert.equal(hintsFrom(safe)[0]?.above, 6);
});

test('rules 2/3 do not fire when the card beats the top, or when a slap risk was real', () => {
  assert.deepEqual(hintsFrom(withHistory([note({ player: 'a', card: std('hearts-12'), topBefore: 10, lastToPlay: true })])), []);
  assert.deepEqual(hintsFrom(withHistory([note({ player: 'a', card: std('hearts-6'), topBefore: 10, slapRiskAfter: 0.6 })])), []);
});

test('rule 4: a high card into a slap risk hints that the player is emptying the suit', () => {
  const hints = hintsFrom(withHistory([note({ player: 'a', card: std('spades-13'), slapRiskAfter: 0.8 })]));
  assert.deepEqual(hints, [{ player: 'a', suit: 'spades', kind: 'short', above: 0, strength: 0.5, trick: 0, seq: 1 }]);
  assert.equal(READ_TUNING.highRank, 12);
});

test('a slap off the led suit gives no rank hint', () => {
  assert.deepEqual(hintsFrom(withHistory([note({ player: 'a', card: std('clubs-3'), lead: false, sameSuit: false, topBefore: 10, lastToPlay: true })])), []);
});

test('a hint ends when the player picks up a card of its suit (a note before the reset is dropped)', () => {
  const m = withHistory([note({ player: 'a', card: std('clubs-3'), lead: true, slapRiskAfter: 0, seq: 1 })]);
  m.resetSuit.a = { clubs: 5 };
  assert.deepEqual(hintsFrom(m), []);
  m.resetSuit.a = { hearts: 5 };
  assert.equal(hintsFrom(m).length, 1, 'a pick-up of another suit does not end a clubs hint');
});

test('weights never reach zero, and a known card never moves a weight', () => {
  const m = withHistory([]);
  const deal = { a: cards('clubs-14', 'hearts-2'), b: cards('clubs-13') } as Record<PlayerId, Card[]>;
  const hint: Hint = { player: 'a', suit: 'clubs', kind: 'above', above: 2, strength: 1, trick: 0, seq: 0 };
  // Unknown: clubs-14 breaks the hint once.
  assert.equal(breaksOf(m, deal, hint), 1);
  assert.ok(weightOf(m, deal, [hint], {}) > 0);
  m.known.a = new Map([['clubs-14', standard('clubs-14')]]);
  // Known: the same card is a fact, so nothing breaks.
  assert.equal(breaksOf(m, deal, hint), 0);
  assert.equal(weightOf(m, deal, [hint], {}), 1);
});

test('a low lead on trick 2 lowers the share of deals where that player holds a high card of the suit by 30% or more', () => {
  // Three players: I hold 4 cards, a and b hold 6 each. a's history says: led clubs-3 while safe.
  const pos = position({
    order: ['me', 'a', 'b'],
    me: 'me',
    hands: { me: cards('spades-2', 'spades-3', 'spades-4', 'spades-5'), a: cards('clubs-2', 'clubs-4', 'clubs-5', 'clubs-6', 'clubs-7', 'clubs-8'), b: cards('hearts-2', 'hearts-3', 'hearts-4', 'hearts-5', 'hearts-6', 'hearts-7') },
    leader: 'me',
    turn: 'me',
    events: [{ type: 'roundStarted', round: 1, dealer: 'me', ultimate: false } as SessionEvent],
    level: 'hard',
  });
  const m = pos.memory;
  m.history = [note({ player: 'a', card: std('clubs-3'), lead: true, slapRiskAfter: 0, trick: 1 })];
  const highClubs = (deals: readonly Record<PlayerId, Card[]>[]): number =>
    deals.filter((d) => (d.a ?? []).some((c) => isStandard(c) && c.suit === 'clubs' && c.rank > 3)).length / deals.length;
  const plain = highClubs(sampleDeals(m, pos.seen, 2000, seededRng(11)));
  const weighted = highClubs(weightedDeals(m, pos.seen, 2000, 2000, seededRng(11)));
  assert.ok(plain > 0.5, `plain share ${plain}`);
  assert.ok(weighted <= plain * 0.7, `weighted ${weighted} is not 30% below plain ${plain}`);
});

test('remember writes a note for another player standard card, with the table just before it', () => {
  const pos = position({
    order: ['me', 'a', 'b'],
    me: 'me',
    hands: { me: cards('spades-2'), a: cards('clubs-3', 'clubs-4'), b: cards('hearts-9') },
    leader: 'a',
    turn: 'b',
    level: 'hard',
  });
  const m = newMemory('me', 'hard', ['me', 'a', 'b']);
  const events: SessionEvent[] = [{ type: 'cardPlayed', player: 'a', card: standard('clubs-3') } as unknown as SessionEvent];
  remember(m, events, seededRng(3), pos.seen);
  assert.equal(m.history.length, 1);
  const n = m.history[0];
  assert.equal(n?.lead, true);
  assert.equal(n?.position, 0);
  assert.equal(n?.sameSuit, true);
});

test('Easy writes no notes, and nothing is written without the view', () => {
  const pos = position({ order: ['me', 'a'], me: 'me', hands: { me: cards('spades-2'), a: cards('clubs-3') }, leader: 'a', turn: 'a', level: 'easy' });
  const events: SessionEvent[] = [{ type: 'cardPlayed', player: 'a', card: standard('clubs-3') } as unknown as SessionEvent];
  const easy = newMemory('me', 'easy', ['me', 'a']);
  remember(easy, events, seededRng(3), pos.seen);
  assert.equal(easy.history.length, 0);
  const normal = newMemory('me', 'normal', ['me', 'a']);
  remember(normal, events, seededRng(3));
  assert.equal(normal.history.length, 0);
});

test('a note written inside a batch uses the count from before the later plays (9av.A)', () => {
  // b has one card left after the batch, and plays it later in the same batch: a's note must see b with two.
  const pos = position({
    order: ['me', 'a', 'b'],
    me: 'me',
    hands: { me: cards('spades-2'), a: cards('clubs-3'), b: [] },
    leader: 'a',
    turn: 'a',
    level: 'hard',
  });
  const m = newMemory('me', 'hard', ['me', 'a', 'b']);
  const events: SessionEvent[] = [
    { type: 'cardPlayed', player: 'a', card: standard('clubs-3') } as unknown as SessionEvent,
    { type: 'cardPlayed', player: 'b', card: standard('hearts-9') } as unknown as SessionEvent,
  ];
  remember(m, events, seededRng(3), pos.seen);
  // Both plays are other players' cards, so both get a note; a's is first.
  assert.equal(m.history.length, 2);
  assert.equal(m.history[0]?.player, 'a');
  // b is after a and counted once at that moment (pos.seen says 0, the later play adds one back): risk > 0.
  assert.ok((m.history[0]?.slapRiskAfter ?? 0) > 0);
});

test('with no hints every deal weighs the same, and weighted deals are a resample of the pool', () => {
  const pos = position({ order: ['me', 'a'], me: 'me', hands: { me: cards('spades-2'), a: cards('clubs-3') }, leader: 'a', turn: 'a', level: 'hard' });
  const m: Memory = newMemory('me', 'hard', ['me', 'a']);
  assert.deepEqual(hintsFrom(m), []);
  const deals = weightedDeals(m, pos.seen, 30, 30, seededRng(5));
  assert.equal(deals.length, 30);
  for (const d of deals) assert.ok(Object.keys(d).length >= 1);
});
