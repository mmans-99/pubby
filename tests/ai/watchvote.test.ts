// CODE.md 9bg (3.10.0): Like people's Deal again by the cards only, a computer that is out asks to watch,
// the watch stop, and the one-card and follow timings. Hand-made positions (position.ts).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seededRng } from '../../src/rules/rng.ts';
import { chooseCallVote, chooseVote, chooseWatch, chooseWatchStop } from '../../src/ai/moves.ts';
import { decide } from '../../src/ai/decide.ts';
import { PEOPLE_TUNING, dangerAverage } from '../../src/ai/people.ts';
import { handBadness, handDanger } from '../../src/ai/eval.ts';
import { thinkMs } from '../../src/ai/persona.ts';
import { playStyle } from '../../src/ai/playstyles.ts';
import type { Persona } from '../../src/ai/persona.ts';
import type { AiSeen } from '../../src/ai/seen.ts';
import { cards, position } from './position.ts';
import { remember } from '../../src/ai/memory.ts';

const ORDER = ['p1', 'p2', 'p3', 'p4'];
const WEAK_14 = ['clubs-10', 'diamonds-12', 'diamonds-8', 'clubs-4', 'spades-12', 'hearts-13', 'hearts-5', 'hearts-2', 'clubs-5', 'spades-11', 'clubs-13', 'diamonds-13', 'clubs-14', 'hearts-6'];
const PEOPLE: Persona = { level: 'normal', personality: 'counter', style: 'people' };

/** A seen copy where p1 is the one person and the rest are computers (watching is for one-person games). */
function oneHuman(seen: AiSeen): AiSeen {
  const players = seen.session.players.map((p, i) => ({ ...p, computer: i > 0 }));
  return { ...seen, session: { ...seen.session, players } };
}

/** A playing position: me (p2) is out; p1, p3, p4 still hold cards (the counts are what the AI sees). */
function outPosition(hands: Record<string, string[]>, style: 'classic' | 'people' = 'people') {
  const pos = position({
    order: ORDER,
    me: 'p2',
    hands: {
      p1: cards(...(hands.p1 ?? [])),
      p2: [],
      p3: cards(...(hands.p3 ?? [])),
      p4: cards(...(hands.p4 ?? [])),
    },
    leader: 'p1',
    turn: 'p1',
    events: [{ type: 'roundStarted', round: 1, dealer: 'p4', ultimate: false }],
    style,
  });
  return { ...pos, seen: oneHuman(pos.seen) };
}

const FIVE = ['hearts-2', 'hearts-3', 'hearts-4', 'hearts-5', 'hearts-6'];

// ---- 9bg.A: Deal again by the cards only ----

function reshuffleSeen(myHand: string[], style: 'classic' | 'people') {
  const pos = outPosition({ p1: FIVE, p3: FIVE, p4: FIVE }, style);
  const view = {
    ...pos.seen.view,
    myHand: cards(...myHand),
    canCallReshuffle: true,
    vote: { kind: 'reshuffle', calledBy: 'p1', value: null, voted: [], myBallot: null, awaitingHost: false },
  };
  return { seen: { ...pos.seen, view } as unknown as AiSeen, persona: { ...pos.persona, style: style === 'people' ? 'people' : undefined } as Persona };
}

test('9bg.A: the same weak hand gives the same vote over 100 rolls (no random roll)', () => {
  const { seen, persona } = reshuffleSeen(WEAK_14, 'people');
  const ballots = new Set<string>();
  for (let seed = 1; seed <= 100; seed++) {
    const a = chooseVote(seen, persona, seededRng(seed));
    ballots.add(a && a.type === 'castVote' ? a.ballot : 'none');
  }
  assert.deepEqual([...ballots], ['yes']);
});

test('9bg.A: the ballot follows the cards (worse than average says yes), the same on every roll', () => {
  const hand = ['hearts-14', 'spades-14', 'clubs-2'];
  const { seen, persona } = reshuffleSeen(hand, 'people');
  const worse = handBadness(cards(...hand)) > 0 || handDanger(cards(...hand)) > dangerAverage(hand.length);
  const ballots = new Set<string>();
  for (let seed = 1; seed <= 100; seed++) {
    const a = chooseVote(seen, persona, seededRng(seed));
    ballots.add(a && a.type === 'castVote' ? a.ballot : 'none');
  }
  assert.deepEqual([...ballots], [worse ? 'yes' : 'no']);
});

test('9bg.A: a weak hand always calls Deal again, on every roll', () => {
  const weak = reshuffleSeen(WEAK_14, 'people');
  for (let seed = 1; seed <= 50; seed++) {
    const c = chooseCallVote(weak.seen, weak.persona, seededRng(seed));
    assert.ok(c && c.type === 'callVote', `weak hand calls (seed ${seed})`);
  }
});

// ---- 9bg.B: timing ----

test('9bg.B: Like people one-card moves take 0.6 to 1.4 s; follow with a choice is at least 0.9 s', () => {
  const forced = [] as number[];
  for (let seed = 1; seed <= 1000; seed++) forced.push(thinkMs('forced', 'normal', seededRng(seed), 0.2, false, true));
  assert.ok(Math.min(...forced) >= 600 && Math.max(...forced) <= 1400);
});

test('9bg.B: a Like people follow with a real choice carries a 0.9 s minimum', () => {
  // p2 led a club; I (p1) hold two hearts, so every card is legal and the follow is a real choice.
  const pos = position({
    order: ORDER,
    me: 'p1',
    hands: { p1: cards('hearts-2', 'hearts-9'), p2: cards('clubs-5'), p3: cards('spades-2', 'spades-3'), p4: cards('diamonds-2', 'diamonds-3') },
    leader: 'p2',
    turn: 'p1',
    plays: [{ player: 'p2', cardId: 'clubs-5' }],
    events: [{ type: 'roundStarted', round: 1, dealer: 'p4', ultimate: false }],
    style: 'people',
  });
  const d = decide(pos.seen, pos.memory, PEOPLE, seededRng(3));
  assert.ok(d, 'a decision is made');
  assert.equal(d.minMs, 900);
});

// ---- 9bg.C: watching after going out ----

test('9bg.C: an out Like people computer asks the rival if still in', () => {
  const pos = outPosition({ p1: FIVE, p3: FIVE.slice(0, 2), p4: FIVE });
  const grudges = { p3: PEOPLE_TUNING.watchRivalGrudge };
  const a = chooseWatch(pos.seen, pos.memory, PEOPLE, grudges);
  assert.deepEqual(a, { type: 'requestPeek', by: 'p2', target: 'p3' });
});

test('9bg.C: without a rival it asks the player with the fewest cards', () => {
  const pos = outPosition({ p1: FIVE, p3: FIVE.slice(0, 2), p4: FIVE });
  const a = chooseWatch(pos.seen, pos.memory, PEOPLE, {});
  assert.deepEqual(a, { type: 'requestPeek', by: 'p2', target: 'p3' });
});

test('9bg.C: it needs two others still holding cards, and it is Like people only', () => {
  const one = outPosition({ p1: [], p3: [], p4: FIVE.slice(0, 2) });
  assert.equal(chooseWatch(one.seen, one.memory, PEOPLE, {}), null);
  const classic = outPosition({ p1: FIVE, p3: FIVE, p4: FIVE }, 'classic');
  assert.equal(chooseWatch(classic.seen, classic.memory, { level: 'normal', personality: 'counter' }, {}), null);
});

test('9bg.C: one ask per player each round (a refused watch is not asked again)', () => {
  const pos = outPosition({ p1: FIVE, p3: FIVE.slice(0, 2), p4: FIVE.slice(0, 3) });
  pos.memory.watchAsked.push('p3');
  const a = chooseWatch(pos.seen, pos.memory, PEOPLE, {});
  assert.deepEqual(a, { type: 'requestPeek', by: 'p2', target: 'p4' });
});

test('9bg.C: a watch stops after the minimum on a coin toss, and always by the maximum', () => {
  const pos = outPosition({ p1: FIVE, p3: FIVE, p4: FIVE });
  const shown = { ...pos.seen, session: { ...pos.seen.session, peeks: [{ viewer: 'p2', target: 'p3', showing: true }] } } as AiSeen;
  pos.memory.watchStart = 0;
  pos.memory.trickCount = PEOPLE_TUNING.watchTricksMin - 1;
  assert.equal(chooseWatchStop(shown, pos.memory, seededRng(1)), null, 'too early');
  pos.memory.trickCount = PEOPLE_TUNING.watchTricksMax;
  assert.deepEqual(chooseWatchStop(shown, pos.memory, seededRng(1)), { type: 'stopPeek', by: 'p2', other: 'p3' });
  pos.memory.trickCount = PEOPLE_TUNING.watchTricksMin;
  const stops = new Set<string>();
  for (let seed = 1; seed <= 40; seed++) stops.add(chooseWatchStop(shown, pos.memory, seededRng(seed)) ? 'stop' : 'wait');
  assert.deepEqual([...stops].sort(), ['stop', 'wait']);
});

test('9bg.C: a watch that is not showing yet is not stopped', () => {
  const pos = outPosition({ p1: FIVE, p3: FIVE, p4: FIVE });
  const pending = { ...pos.seen, session: { ...pos.seen.session, peeks: [{ viewer: 'p2', target: 'p3', showing: false }] } } as AiSeen;
  pos.memory.watchStart = 0;
  pos.memory.trickCount = PEOPLE_TUNING.watchTricksMax;
  assert.equal(chooseWatchStop(pending, pos.memory, seededRng(1)), null);
});

test('9bn.C: computers never ask to watch: decide never returns a requestPeek for an out computer (every style, 30 seeds)', () => {
  // Same position as the old 9bg.C decision test. Like people, Classic and the four play styles all get the same check.
  const pos = outPosition({ p1: FIVE, p3: FIVE, p4: FIVE.slice(0, 3) });
  const styled = (id: 'schemer' | 'speedster' | 'folder' | 'crafty' | 'tortoise'): Persona => ({ level: playStyle(id).base, personality: 'counter', style: 'people', play: id });
  const personas: Persona[] = [PEOPLE, { level: 'hard', personality: 'counter', style: 'people' }, { level: 'normal', personality: 'counter' }, ...(['schemer', 'speedster', 'folder', 'crafty', 'tortoise'] as const).map(styled)];
  for (const persona of personas) {
    for (let seed = 1; seed <= 30; seed++) {
      const d = decide(pos.seen, pos.memory, persona, seededRng(seed));
      for (const a of d?.actions ?? []) assert.notEqual(a.type, 'requestPeek', `${persona.level} ${persona.play ?? ''} seed ${seed}`);
    }
  }
});
