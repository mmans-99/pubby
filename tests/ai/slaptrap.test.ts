// 9bt.E (4.5.0, PROJECT.md 12ao, CODE.md 9bt): the slap trap (the guard passes a slap instead of walking into it), the
// joker and nothing-at-risk rules (9bt.B), and the Crafty One is in every style list. Hand-made positions from position.ts,
// plus the 12 Dec recording (testbed/recordings/2026-12-12.json) for the trap itself.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seededRng } from '../../src/rules/rng.ts';
import type { Persona } from '../../src/ai/persona.ts';
import { cardRules, chooseCardDetail, slapGuard } from '../../src/ai/moves.ts';
import { loadRecordings, positionFromRecording } from './recorded.ts';
import { cards, position, standard, type Position } from './position.ts';
import type { PlayerId, SessionEvent } from '../../src/session/types.ts';

const REC_FILE = 'testbed/recordings/2026-12-12.json';
const ORDER4 = ['p1', 'p2', 'p3', 'p4'];
const ORDER2 = ['p1', 'p2'];
const START: SessionEvent = { type: 'roundStarted', round: 1, dealer: 'p4', ultimate: false };

function legalOf(pos: Position): Set<string> {
  return new Set(pos.seen.view.legalCardIds);
}

function playedId(d: { action: { type: string; cardId?: string } | null }): string {
  return d.action?.type === 'playCard' ? String(d.action.cardId) : '';
}

// ---- 9bt.E.2: the trap position from the recording ----

test('9bt.E.2 trap: at log 2288 (game 0) the Schemer P2 never leads a heart and plays spades-5 (seeds 0 to 11)', () => {
  const rec = loadRecordings(REC_FILE).games[0];
  assert.ok(rec);
  // The seat order: the last seatsShuffled before log 2288 is at 2201 (P2 P4 P1 P3 P5).
  const order: PlayerId[] = ['P2', 'P4', 'P1', 'P3', 'P5'];
  const pos = positionFromRecording(rec, 2288, 'P2', { level: 'hard', style: 'people', order });
  const persona: Persona = { level: 'hard', personality: 'counter', style: 'people', play: 'schemer' };
  for (let seed = 0; seed <= 11; seed++) {
    const d = chooseCardDetail(pos.seen, pos.memory, persona, seededRng(seed));
    const id = playedId(d);
    assert.ok(!id.startsWith('hearts'), `seed ${seed}: never a heart (got ${id})`);
    assert.equal(id, 'spades-5', `seed ${seed}`);
  }
});

// ---- 9bt.E.3: built positions ----

test('9bt.A.4: no safe suit, three or more still in: the second suit (the one with a player between me and its missing player) is led, lowest card', () => {
  // Me (p1): hearts-3 and spades-5, both known slaps. p2 is out of hearts (straight after me). p3 is out of spades,
  // with p2 between us, so p2 may go over a spade. Hearts has no one between me and the missing player.
  const pos = position({
    order: ORDER4, me: 'p1', leader: 'p1', turn: 'p1', level: 'hard', personality: 'counter',
    hands: { p1: cards('hearts-3', 'spades-5'), p2: cards('clubs-2'), p3: cards('clubs-3'), p4: cards('clubs-5') },
    events: [START],
  });
  pos.memory.voids.p2!.add('hearts');
  pos.memory.voids.p3!.add('spades');
  assert.equal(slapGuard(pos.seen, pos.memory, 'hearts-3', legalOf(pos)), 'spades-5');
});

test('9bt.A.4: the suit whose missing player sits straight after me is the last choice (two suits, same count)', () => {
  // p2 (straight after me) is out of hearts; p4 (two seats after, with p2 and p3 between) is out of spades.
  const pos = position({
    order: ORDER4, me: 'p1', leader: 'p1', turn: 'p1', level: 'normal',
    hands: { p1: cards('hearts-3', 'spades-5'), p2: cards('clubs-2'), p3: cards('clubs-3'), p4: cards('clubs-5') },
    events: [START],
  });
  pos.memory.voids.p2!.add('hearts');
  pos.memory.voids.p4!.add('spades');
  // Spades: between = p2, p3 (score from two players). Hearts: between = nobody (score 0). Spades wins.
  assert.equal(slapGuard(pos.seen, pos.memory, 'hearts-3', legalOf(pos)), 'spades-5');
});

test('9bt.B.1: a joker led, a safe suit held: the joker is not played, the lowest card of the safe suit is', () => {
  // Me (p3) hold a joker, hearts-9 and clubs-4. p2 led a joker. Hearts is safe: p2 and p4 hold known hearts.
  // Clubs are risky: p2 and p4 are known out of clubs. Chances: hearts 0, clubs 1, so the joker is answered with a card.
  const pos = position({
    order: ORDER4, me: 'p3', leader: 'p2', turn: 'p3', level: 'hard', personality: 'counter', jokers: true,
    hands: { p1: cards('hearts-4'), p2: cards('hearts-12', 'clubs-9'), p3: cards('joker-3', 'hearts-9', 'clubs-4'), p4: cards('hearts-10') },
    events: [START, { type: 'jokerPlayed', player: 'p2', asLeader: true }],
    acted: ['p2'],
  });
  pos.memory.known.p1 = new Map([['hearts-4', standard('hearts-4')]]);
  pos.memory.known.p2 = new Map([['hearts-12', standard('hearts-12')]]);
  pos.memory.known.p4 = new Map([['hearts-10', standard('hearts-10')]]);
  pos.memory.voids.p2!.add('clubs');
  pos.memory.voids.p4!.add('clubs');
  const persona: Persona = { level: 'hard', personality: 'counter' };
  assert.equal(cardRules(pos.seen, pos.memory, 'joker-3', legalOf(pos), null), 'hearts-9');
  for (let seed = 1; seed <= 20; seed++) {
    const id = playedId(chooseCardDetail(pos.seen, pos.memory, persona, seededRng(seed)));
    assert.notEqual(id, 'joker-3', `seed ${seed}`);
  }
});

test('9bt.B.1: a joker led, every suit I hold likely to be slapped: the joker is kept as the answer', () => {
  // Me (p3) hold a joker, spades-4 and clubs-7. p2 and p4 are known out of both suits.
  const pos = position({
    order: ORDER4, me: 'p3', leader: 'p2', turn: 'p3', level: 'hard', personality: 'counter', jokers: true,
    hands: { p1: cards('hearts-2'), p2: cards('hearts-12', 'diamonds-9'), p3: cards('joker-3', 'spades-4', 'clubs-7'), p4: cards('hearts-10') },
    events: [START, { type: 'jokerPlayed', player: 'p2', asLeader: true }],
    acted: ['p2'],
  });
  pos.memory.voids.p2!.add('spades');
  pos.memory.voids.p2!.add('clubs');
  pos.memory.voids.p4!.add('spades');
  pos.memory.voids.p4!.add('clubs');
  assert.equal(cardRules(pos.seen, pos.memory, 'joker-3', legalOf(pos), null), 'joker-3');
});

test('9bt.B.2: a king led, I hold the 3 and 7 of the suit and a joker: the 7 (no joker over a safe card)', () => {
  // p2 leads the K of hearts (rank 13). Me (p3): hearts-3, hearts-7, joker-3. p4 still to play.
  const pos = position({
    order: ORDER4, me: 'p3', leader: 'p2', turn: 'p3', level: 'hard', personality: 'counter', jokers: true,
    hands: { p1: cards('clubs-2'), p2: cards('hearts-13'), p3: cards('joker-3', 'hearts-3', 'hearts-7'), p4: cards('clubs-5') },
    plays: [{ player: 'p2', cardId: 'hearts-13' }],
    events: [START, { type: 'cardPlayed', player: 'p2', card: standard('hearts-13') }],
  });
  assert.equal(cardRules(pos.seen, pos.memory, 'joker-3', legalOf(pos), null), 'hearts-7');
  for (let seed = 1; seed <= 20; seed++) {
    const id = playedId(chooseCardDetail(pos.seen, pos.memory, { level: 'hard', personality: 'counter' }, seededRng(seed)));
    assert.notEqual(id, 'joker-3', `seed ${seed}`);
  }
});

test('9bt.B.3a: last of the two, a joker led, I hold 2 and 10 of diamonds: the 10 (nothing at risk, highest card)', () => {
  const pos = position({
    order: ORDER2, me: 'p1', leader: 'p2', turn: 'p1', level: 'normal', personality: 'counter', jokers: true,
    hands: { p1: cards('diamonds-2', 'diamonds-10'), p2: cards('clubs-6') },
    events: [START, { type: 'jokerPlayed', player: 'p2', asLeader: true }],
    acted: ['p2'],
  });
  assert.equal(cardRules(pos.seen, pos.memory, 'diamonds-2', legalOf(pos), null), 'diamonds-10');
  const id = playedId(chooseCardDetail(pos.seen, pos.memory, { level: 'normal', personality: 'counter' }, seededRng(1)));
  assert.equal(id, 'diamonds-10');
});

test('9bt.B.3b: last to play, following suit, every card of the suit above the top: my highest of the suit', () => {
  // p1 leads hearts-5, p2 hearts-6, p3 hearts-8. Me (p4): hearts-9, hearts-12 and a club. Chosen: hearts-9.
  const pos = position({
    order: ORDER4, me: 'p4', leader: 'p1', turn: 'p4', level: 'normal', personality: 'counter',
    hands: { p1: cards('clubs-2'), p2: cards('clubs-3'), p3: cards('clubs-4'), p4: cards('hearts-9', 'hearts-12', 'clubs-6') },
    plays: [{ player: 'p1', cardId: 'hearts-5' }, { player: 'p2', cardId: 'hearts-6' }, { player: 'p3', cardId: 'hearts-8' }],
    events: [
      START,
      { type: 'cardPlayed', player: 'p1', card: standard('hearts-5') },
      { type: 'cardPlayed', player: 'p2', card: standard('hearts-6') },
      { type: 'cardPlayed', player: 'p3', card: standard('hearts-8') },
    ],
  });
  assert.equal(cardRules(pos.seen, pos.memory, 'hearts-9', legalOf(pos), null), 'hearts-12');
});

// ---- the new style is in every list the code keeps ----

test('9bt.D: The Crafty One is a shown style, the chip after The Wildcard, and is not Random-only', async () => {
  const { SHOWN_PLAY_STYLES, SEAT_CHIPS, playStyle, PLAY_STYLE_IDS } = await import('../../src/ai/playstyles.ts');
  assert.deepEqual(SHOWN_PLAY_STYLES, ['schemer', 'speedster', 'folder', 'crafty']);
  assert.ok(PLAY_STYLE_IDS.includes('crafty'));
  assert.deepEqual(SEAT_CHIPS, ['random', 'schemer', 'speedster', 'folder', 'crafty', 'hard']);
  assert.equal(playStyle('crafty').name, 'The Crafty One');
  assert.equal(playStyle('crafty').base, 'hard');
  assert.equal(playStyle('schemer').jokerEarly, 0);
});
