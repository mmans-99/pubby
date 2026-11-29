// CODE.md 9bc (3.7.2): missing suits worked out by elimination, forfeits only when proven lost, and positions
// taken from the shared recording testbed/recordings/2026-11-28.json (game 0, 3.7.1, online, host's phone).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SUITS, type Card } from '../../src/rules/cards.ts';
import { seededRng } from '../../src/rules/rng.ts';
import type { SessionEvent } from '../../src/session/types.ts';
import { handsAt } from '../../src/session/recording_replay.ts';
import { newMemory, remember } from '../../src/ai/memory.ts';
import type { Persona } from '../../src/ai/persona.ts';
import { chooseCard, chooseLastTwoForfeit, takeLeadTag } from '../../src/ai/moves.ts';
import { provenLost, FINAL_TWO_PROOF } from '../../src/ai/lasttwo.ts';
import { cards, position, standard } from './position.ts';
import { loadRecordings, positionFromRecording } from './recorded.ts';

const REC_FILE = 'testbed/recordings/2026-11-28.json';
function chosen(action: unknown): string | undefined {
  const a = action as { type?: string; cardId?: string } | null;
  return a?.type === 'playCard' ? a.cardId : undefined;
}

const START = { type: 'roundStarted' as const, round: 1, dealer: 'P1', ultimate: false } as unknown as SessionEvent;

// --- 9bc.A: the recording replays exactly ---------------------------------------------------------------

test('9bc.A handsAt gives the snapshot hands at every snapshot of game 0', () => {
  const rec = loadRecordings(REC_FILE).games[0];
  assert.ok(rec);
  let checked = 0;
  for (const s of rec.hands) {
    if (s.logAt >= rec.log.length) continue;
    const at = handsAt(rec, s.logAt);
    for (const [label, ids] of Object.entries(s.hands)) {
      const std = ids.filter((id) => !id.startsWith('joker')).sort().join(',');
      const jokers = ids.filter((id) => id.startsWith('joker')).length;
      assert.equal([...(at.hands[label] ?? [])].sort().join(','), std, `${label} at log ${s.logAt}`);
      assert.equal(at.jokers[label] ?? 0, jokers, `${label} jokers at log ${s.logAt}`);
    }
    checked++;
  }
  assert.ok(checked > 50);
});

// --- 9bc.B: missing suit by elimination -----------------------------------------------------------------

/** Cards played off the table as complete tricks (no one holds them): each is led and taken to the waste pile. */
function playedAway(ids: readonly string[]): SessionEvent[] {
  const out: SessionEvent[] = [];
  for (const id of ids) {
    out.push({ type: 'cardPlayed', player: 'p3', card: standard(id) } as unknown as SessionEvent);
    out.push({ type: 'trickResolved' } as unknown as SessionEvent);
  }
  return out;
}

test('9bc.B declared + three suits shown: the fourth suit is a void', () => {
  const order = ['p1', 'p2', 'p3'];
  const m = newMemory('p1', 'normal', order);
  remember(m, [
    START,
    { type: 'missingSuitDeclared', player: 'p2' } as unknown as SessionEvent,
  ], seededRng(1));
  // p2 leads three different suits (each lead is a trick of its own).
  remember(m, [
    { type: 'cardPlayed', player: 'p2', card: standard('hearts-3') } as unknown as SessionEvent,
    { type: 'trickResolved' } as unknown as SessionEvent,
    { type: 'cardPlayed', player: 'p2', card: standard('diamonds-4') } as unknown as SessionEvent,
    { type: 'trickResolved' } as unknown as SessionEvent,
  ], seededRng(1));
  assert.equal(m.voids.p2?.has('clubs'), false, 'two suits shown: nothing yet');
  remember(m, [
    { type: 'cardPlayed', player: 'p2', card: standard('spades-2') } as unknown as SessionEvent,
    { type: 'trickResolved' } as unknown as SessionEvent,
  ], seededRng(1));
  assert.equal(m.voids.p2?.has('clubs'), true);
  assert.equal(m.voids.p2?.size, 1, 'no other void');
});

test('9bc.B declared + the missing suit picked up first: no void', () => {
  const order = ['p1', 'p2', 'p3'];
  const m = newMemory('p1', 'normal', order);
  remember(m, [START, { type: 'missingSuitDeclared', player: 'p2' } as unknown as SessionEvent], seededRng(1));
  // p2 takes a whole hand (every suit comes to them), then shows three suits.
  remember(m, [
    { type: 'cardsTaken', requester: 'p2', target: 'p3', count: 0 } as unknown as SessionEvent,
    { type: 'cardPlayed', player: 'p2', card: standard('hearts-3') } as unknown as SessionEvent,
    { type: 'trickResolved' } as unknown as SessionEvent,
    { type: 'cardPlayed', player: 'p2', card: standard('diamonds-4') } as unknown as SessionEvent,
    { type: 'trickResolved' } as unknown as SessionEvent,
    { type: 'cardPlayed', player: 'p2', card: standard('spades-2') } as unknown as SessionEvent,
    { type: 'trickResolved' } as unknown as SessionEvent,
  ], seededRng(1));
  assert.equal(m.voids.p2?.has('clubs'), false);
});

test('9bc.B is not used by Easy (it learns voids from slaps only)', () => {
  const m = newMemory('p1', 'easy', ['p1', 'p2', 'p3']);
  remember(m, [
    START,
    { type: 'missingSuitDeclared', player: 'p2' } as unknown as SessionEvent,
    { type: 'cardPlayed', player: 'p2', card: standard('hearts-3') } as unknown as SessionEvent,
    { type: 'trickResolved' } as unknown as SessionEvent,
    { type: 'cardPlayed', player: 'p2', card: standard('diamonds-4') } as unknown as SessionEvent,
    { type: 'trickResolved' } as unknown as SessionEvent,
    { type: 'cardPlayed', player: 'p2', card: standard('spades-2') } as unknown as SessionEvent,
    { type: 'trickResolved' } as unknown as SessionEvent,
  ], seededRng(1));
  assert.equal(m.voids.p2?.has('clubs'), false);
});

/**
 * A recorded lead. Classic never attacks. Like people may lead its deliberate attack (9bb.C) into a suit a
 * player is missing, and that is the only lead into a known void it is allowed (takeLeadTag says which).
 */
function leadsInto(logIndex: number, level: Persona['level'], style: 'classic' | 'people', suit: string): void {
  const rec = loadRecordings(REC_FILE).games[0];
  assert.ok(rec);
  const persona: Persona = { level, personality: 'counter', ...(style === 'people' ? { style: 'people' as const } : {}) };
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const p = positionFromRecording(rec, logIndex, 'P2', { level, style });
    const id = chosen(chooseCard(p.seen, p.memory, persona, seededRng(seed)));
    assert.ok(id !== undefined, 'a card is chosen');
    if (!id.startsWith(suit)) continue;
    assert.equal(takeLeadTag()?.kind, 'attack', `seed ${seed} led ${id} without the attack lead`);
  }
}

for (const level of ['normal', 'hard'] as const) {
  for (const style of ['classic', 'people'] as const) {
    test(`9bc.B recording log 168 (${level}, ${style}): P2 does not lead clubs`, () => leadsInto(168, level, style, 'clubs'));
    test(`9bc.B recording log 2650 (${level}, ${style}): P2 does not lead diamonds`, () => leadsInto(2650, level, style, 'diamonds'));
    test(`9bc.B recording log 2942 (${level}, ${style}): P2 does not lead spades`, () => leadsInto(2942, level, style, 'spades'));
  }
}

// --- 9bc.C: forfeit only when proven lost ----------------------------------------------------------------

/** A two-player position where every other standard card has been played away, so P2's hand is exact. */
function twoPlayerEnd(me: Card[], opp: Card[]) {
  const order = ['p1', 'p2'];
  const used = new Set([...me, ...opp].map((c) => c.id));
  const all: string[] = [];
  for (const suit of SUITS) for (let r = 2; r <= 14; r++) all.push(`${suit}-${r}`);
  const away = all.filter((id) => !used.has(id));
  return position({
    order,
    me: 'p1',
    leader: 'p1',
    turn: 'p1',
    hands: { p1: me, p2: opp },
    waste: away.map((id) => standard(id)),
    events: [START, ...playedAway(away)],
    level: 'normal',
  });
}

test('9bc.C my hearts A and K against their spades 2: proven lost', () => {
  const p = twoPlayerEnd(cards('hearts-14', 'hearts-13'), cards('spades-2'));
  assert.equal(provenLost(p.seen, p.memory), true);
  const n = { ...p, persona: { level: 'normal' as const, personality: 'counter' as const } };
  assert.equal(chooseLastTwoForfeit(n.seen, n.memory, n.persona, () => 0)?.type, 'forfeit');
});

test('9bc.C a hand that can still win is not proven lost', () => {
  // My spades A against their spades 2: I lead and win.
  const p = twoPlayerEnd(cards('spades-14'), cards('spades-2', 'hearts-2'));
  assert.equal(provenLost(p.seen, p.memory), false);
});

test('9bc.C node cap hit gives not proven', () => {
  const p = twoPlayerEnd(cards('hearts-14', 'hearts-13'), cards('spades-2'));
  const cap = FINAL_TWO_PROOF.nodeCap;
  FINAL_TWO_PROOF.nodeCap = 1;
  try {
    assert.equal(provenLost(p.seen, p.memory), false);
  } finally {
    FINAL_TWO_PROOF.nodeCap = cap;
  }
});

test('9bc.C three players holding cards: never proven (not the last two)', () => {
  const p = position({
    order: ['p1', 'p2', 'p3'],
    me: 'p1',
    leader: 'p1',
    turn: 'p1',
    hands: { p1: cards('hearts-14'), p2: cards('spades-2'), p3: cards('clubs-3') },
    events: [START],
  });
  assert.equal(provenLost(p.seen, p.memory), false);
});

/**
 * Log 256 and 1432: proven lost against best play (9bc.H.1), but not "lost whatever either player plays" (9bc.J,
 * 3.7.2). The other player has a winning line (256) or a pick-up choice (1432), so Normal and Hard do not forfeit.
 */
for (const [logIndex, round] of [[256, 2], [1432, 9]] as const) {
  test(`9bc.J recording log ${logIndex} (round ${round}): not proven lost, no forfeit`, () => {
    const rec = loadRecordings(REC_FILE).games[0];
    assert.ok(rec);
    const p = positionFromRecording(rec, logIndex, 'P2', { level: 'normal' });
    assert.equal(provenLost(p.seen, p.memory), false);
    const persona: Persona = { level: 'normal', personality: 'counter' };
    assert.equal(chooseLastTwoForfeit(p.seen, p.memory, persona, () => 0), null);
  });
}

test('9bc.J a last two where the other player has a winning line and a losing line is not proven lost', () => {
  // Found by comparing the old "some" rule with the new "every" rule on sampled last twos (9bc.J step 2):
  // the old rule says lost, but one of their moves (e.g. diamonds-3) lets me win.
  const p = twoPlayerEnd(cards('diamonds-13', 'hearts-14'), cards('diamonds-8', 'diamonds-3'));
  assert.equal(provenLost(p.seen, p.memory), false);
});

/** 9bc.H.2: Hard's search never switches to a lead into a known missing suit; an attack lead stays its own card. */
test('9bc.H.2 log 1396, Hard with Like people: no search lead into diamonds (only the rule attack)', () => {
  const rec = loadRecordings(REC_FILE).games[0];
  assert.ok(rec);
  const persona: Persona = { level: 'hard', personality: 'counter', style: 'people' };
  for (let seed = 1; seed <= 40; seed++) {
    const p = positionFromRecording(rec, 1396, 'P2', { level: 'hard', style: 'people' });
    const id = chosen(chooseCard(p.seen, p.memory, persona, seededRng(seed)));
    assert.ok(id !== undefined);
    if (id.startsWith('diamonds')) assert.equal(takeLeadTag()?.kind, 'attack', `seed ${seed} led ${id} without the attack`);
  }
});

test('9bc.B fair play: swapping hidden cards between unseen players leaves the deduced voids the same', () => {
  const events = [
    START,
    { type: 'missingSuitDeclared', player: 'p2' } as unknown as SessionEvent,
    { type: 'cardPlayed', player: 'p2', card: standard('hearts-3') } as unknown as SessionEvent,
    { type: 'trickResolved' } as unknown as SessionEvent,
    { type: 'cardPlayed', player: 'p2', card: standard('diamonds-4') } as unknown as SessionEvent,
    { type: 'trickResolved' } as unknown as SessionEvent,
    { type: 'cardPlayed', player: 'p2', card: standard('spades-2') } as unknown as SessionEvent,
    { type: 'trickResolved' } as unknown as SessionEvent,
  ];
  const a = position({ order: ['p1', 'p2', 'p3'], me: 'p1', leader: 'p1', turn: 'p1', hands: { p1: cards('hearts-14'), p2: cards('clubs-9'), p3: cards('clubs-3', 'diamonds-9') }, events: events as never[] });
  const b = position({ order: ['p1', 'p2', 'p3'], me: 'p1', leader: 'p1', turn: 'p1', hands: { p1: cards('hearts-14'), p2: cards('clubs-9'), p3: cards('diamonds-7', 'clubs-12') }, events: events as never[] });
  const voids = (m: typeof a.memory) => JSON.stringify(Object.fromEntries(Object.entries(m.voids).map(([k, v]) => [k, [...v].sort()])));
  assert.equal(voids(a.memory), voids(b.memory));
  assert.equal(a.memory.voids.p2?.has('clubs'), true);
});
