// CODE.md 9be (3.8.1): a computer trapped by the next player (every card it could lead is certain to be slapped)
// asks that player for their cards. Positions: hand-made (position.ts) and the 1 Dec 2026 recording, game 0
// (testbed/recordings/2026-12-01.json; random seats drawn once at the start, so the order is passed in).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chooseTakeAsk } from '../../src/ai/moves.ts';
import { lockedLead } from '../../src/ai/eval.ts';
import type { Suit } from '../../src/rules/cards.ts';
import type { PlayerId, SessionEvent } from '../../src/session/types.ts';
import type { Level } from '../../src/ai/persona.ts';
import { card, cards, position } from './position.ts';
import { loadRecordings, positionFromRecording } from './recorded.ts';

const REC_FILE = 'testbed/recordings/2026-12-01.json';
const SEATS: PlayerId[] = ['P1', 'P2', 'P3', 'P4', 'P5'];
const LOG_LOCK = 1043; // round 6, P3 about to lead; P5 slapped it six times after this

const ORDER = ['p1', 'p2', 'p3', 'p4'];
const START = { type: 'roundStarted' as const, round: 1, dealer: 'p1', ultimate: false } as SessionEvent;

// The chance roll: `never` is above every level's chance, so only a rule that skips the roll can ask.
const sure = (): number => 0;
const never = (): number => 0.999;

function askedFor(action: unknown): string | undefined {
  const a = action as { type?: string; target?: string } | null;
  return a?.type === 'requestTake' ? a.target : undefined;
}

/**
 * Me (p1) about to lead with hearts only. p2, the next player with cards, holds clubs. With `voidHearts`, the
 * bot knows p2 is out of hearts (a slap or deduction in memory). p3 and p4 hold cards, so there are three holders.
 */
function trapped(opts: { level?: Level; voidHearts?: boolean; joker?: boolean; p1?: string[]; p2?: string[] } = {}) {
  const p1 = cards(...(opts.p1 ?? ['hearts-2', 'hearts-3']));
  const hand = opts.joker ? [...p1, card('joker-p1-0')] : p1;
  const p = position({
    order: ORDER,
    me: 'p1',
    hands: {
      p1: hand,
      p2: cards(...(opts.p2 ?? ['clubs-2', 'clubs-3'])),
      p3: cards('spades-2', 'spades-3'),
      p4: cards('diamonds-2'),
    },
    leader: 'p1',
    turn: 'p1',
    events: [START],
    level: opts.level ?? 'normal',
  });
  if (opts.voidHearts) p.memory.voids.p2 = new Set<Suit>(['hearts']);
  return p;
}

// ---------------------------------------------------------------------------
// The recording (round 6, log 1043): P3 is trapped and should ask P5
// ---------------------------------------------------------------------------

test('9be.C recording: at log 1043 the trapped computer P3 is locked by P5 (classic and people, normal and hard)', () => {
  const rec = loadRecordings(REC_FILE).games[0];
  assert.ok(rec);
  const combos: { level: Level; style?: 'classic' | 'people' }[] = [
    { level: 'normal' },
    { level: 'normal', style: 'people' },
    { level: 'hard' },
    { level: 'hard', style: 'people' },
  ];
  for (const { level, style } of combos) {
    const p = positionFromRecording(rec, LOG_LOCK, 'P3', { level, style, order: SEATS });
    assert.equal(lockedLead(p.memory, p.seen), 'P5', `${level} ${style ?? 'classic'}: locked by P5`);
    assert.equal(askedFor(chooseTakeAsk(p.seen, p.memory, never)), 'P5', `${level} ${style ?? 'classic'}: asks P5`);
  }
});

// ---------------------------------------------------------------------------
// The lock test (9be.A)
// ---------------------------------------------------------------------------

test('9be.A lock: the next player with cards, known void in my only suit, is the trapper', () => {
  const p = trapped({ voidHearts: true });
  assert.equal(lockedLead(p.memory, p.seen), 'p2');
});

test('9be.A not locked: the next player may still hold my suit (no void known)', () => {
  const p = trapped({ voidHearts: false });
  assert.equal(lockedLead(p.memory, p.seen), null);
});

test('9be.A not locked: I hold a joker', () => {
  const p = trapped({ voidHearts: true, joker: true });
  assert.equal(lockedLead(p.memory, p.seen), null);
});

test('9be.A not locked: I hold two suits and the trapper is known void in only one of them', () => {
  const p = trapped({ voidHearts: true, p1: ['hearts-2', 'clubs-4'] });
  assert.equal(lockedLead(p.memory, p.seen), null);
});

test('9be.A elimination: when every other heart is played, p2 is certainly out of hearts without a slap', () => {
  const p = trapped({ voidHearts: false });
  // All 13 hearts: my 2 and 3 are in hand; the other 11 (4 to Ace) have been played.
  for (let r = 4; r <= 14; r++) {
    const c = card(`hearts-${r}`);
    p.memory.played.set(c.id, c);
  }
  assert.equal(lockedLead(p.memory, p.seen), 'p2');
});

test('9be.A not locked: a card of my suit is still hidden, so p2 may hold it', () => {
  const p = trapped({ voidHearts: false });
  // Only the ranks 4 to 13 are played; the Ace of hearts is still hidden.
  for (let r = 4; r <= 13; r++) {
    const c = card(`hearts-${r}`);
    p.memory.played.set(c.id, c);
  }
  assert.equal(lockedLead(p.memory, p.seen), null);
});

test('9be.A fair play: the answer reads only public facts, not the hidden hands', () => {
  const a = trapped({ voidHearts: true, p2: ['clubs-2', 'clubs-3'] });
  const b = trapped({ voidHearts: true, p2: ['clubs-9', 'diamonds-5'] });
  assert.equal(lockedLead(a.memory, a.seen), 'p2');
  assert.equal(lockedLead(b.memory, b.seen), 'p2');
});

// ---------------------------------------------------------------------------
// The ask (9be.B)
// ---------------------------------------------------------------------------

test('9be.B a trapped normal computer asks the trapper at once: no trick gate, no stuck test, no chance roll', () => {
  const p = trapped({ voidHearts: true, level: 'normal' });
  assert.equal(p.memory.trickCount, 0);
  assert.equal(askedFor(chooseTakeAsk(p.seen, p.memory, never)), 'p2');
});

test('9be.B a trapped hard computer asks the trapper', () => {
  const p = trapped({ voidHearts: true, level: 'hard' });
  assert.equal(askedFor(chooseTakeAsk(p.seen, p.memory, never)), 'p2');
});

test('9be.B Easy is unchanged: a trapped Easy computer does not ask', () => {
  const p = trapped({ voidHearts: true, level: 'easy' });
  assert.equal(chooseTakeAsk(p.seen, p.memory, sure), null);
});

test('9be.B no second lock ask in the same between-tricks window (a refused ask is not repeated at once)', () => {
  const p = trapped({ voidHearts: true, level: 'hard' });
  p.memory.lastAskTrick = p.memory.trickCount;
  p.memory.asks = 1;
  assert.equal(chooseTakeAsk(p.seen, p.memory, never), null);
});

test('9be.B the per-round ask limit still applies: Normal asks once a round', () => {
  const p = trapped({ voidHearts: true, level: 'normal' });
  p.memory.asks = 1;
  assert.equal(chooseTakeAsk(p.seen, p.memory, never), null);
});
