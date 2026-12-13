// 9bn (4.1.0, PROJECT.md 12al, CODE.md 9bn): the known-slap guard and the slap memory. Hand-made positions from
// position.ts. Normal and Hard only; every style (Classic, Like people, the four play styles) goes through the guard.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seededRng } from '../../src/rules/rng.ts';
import type { Persona, Level } from '../../src/ai/persona.ts';
import type { AiSeen } from '../../src/ai/seen.ts';
import { chooseCardDetail, setSlapModeForTest, slapGuard } from '../../src/ai/moves.ts';
import { leadRisk, knownSlap } from '../../src/ai/eval.ts';
import { remember } from '../../src/ai/memory.ts';
import { PLAY_STYLE_IDS, playStyle, type PlayStyleId } from '../../src/ai/playstyles.ts';
import { cards, position, standard, type Position } from './position.ts';

const ORDER4 = ['p1', 'p2', 'p3', 'p4'];
const ORDER2 = ['p1', 'p2'];
const START = { type: 'roundStarted' as const, round: 1, dealer: 'p4', ultimate: false };

/** The persona configurations the guard must cover: Classic and Like people at Normal and Hard, and the four styles. */
function configs(): { name: string; persona: Persona }[] {
  const out: { name: string; persona: Persona }[] = [];
  for (const level of ['normal', 'hard'] as const) {
    out.push({ name: `classic ${level}`, persona: { level, personality: 'counter' } });
    out.push({ name: `people ${level}`, persona: { level, personality: 'counter', style: 'people' } });
  }
  for (const id of PLAY_STYLE_IDS as readonly PlayStyleId[]) {
    const base: Level = playStyle(id).base;
    out.push({ name: `style ${id}`, persona: { level: base, personality: 'counter', style: 'people', play: id } });
  }
  return out;
}

function legalOf(seen: AiSeen): Set<string> {
  return new Set(seen.view.legalCardIds);
}

// ---- 9bn.D.1: last two ----

test('9bn: in the last two, a lead never goes into the other player\'s known missing suit (every style, 30 seeds)', () => {
  // Me (p1): hearts and spades. p2 has three cards and is known to be out of hearts.
  for (const c of configs()) {
    for (let seed = 1; seed <= 30; seed++) {
      const pos = position({
        order: ORDER2, me: 'p1', leader: 'p1', turn: 'p1', level: c.persona.level,
        hands: { p1: cards('hearts-3', 'spades-5'), p2: cards('clubs-2', 'clubs-4', 'clubs-9') },
        events: [START],
      });
      pos.memory.voids.p2!.add('hearts');
      const d = chooseCardDetail(pos.seen, pos.memory, c.persona, seededRng(seed));
      assert.equal(d.action?.type, 'playCard', c.name);
      assert.notEqual(d.action?.type === 'playCard' ? d.action.cardId.split('-')[0] : '', 'hearts', `${c.name} seed ${seed}`);
      assert.equal(d.action?.type === 'playCard' ? d.action.cardId : '', 'spades-5', `${c.name} seed ${seed}`);
    }
  }
});

test('9bn: the guard is for the last two only when the other player has two or more cards', () => {
  // Other player has one card: the existing final-two lead rule applies, not this guard.
  const pos = position({
    order: ORDER2, me: 'p1', leader: 'p1', turn: 'p1', level: 'normal',
    hands: { p1: cards('hearts-3', 'spades-5'), p2: cards('clubs-2') },
    events: [START],
  });
  pos.memory.voids.p2!.add('hearts');
  assert.equal(slapGuard(pos.seen, pos.memory, 'hearts-3', legalOf(pos.seen)), 'hearts-3');
});

// ---- 9bn.D.2: repeat ----

test('9bn: a repeat lead (my lead got me slapped on hearts) goes to the last suit that slapped me', () => {
  // Four players. p2 is known to be out of hearts. Hearts got me slapped on my own lead; the last slap on me was by a diamond.
  const pos = position({
    order: ORDER4, me: 'p1', leader: 'p1', turn: 'p1', level: 'normal',
    hands: { p1: cards('hearts-3', 'diamonds-9', 'diamonds-4', 'spades-12'), p2: cards('clubs-2'), p3: cards('clubs-3'), p4: cards('clubs-5') },
    events: [START],
  });
  pos.memory.voids.p2!.add('hearts');
  pos.memory.slappedLeads.add('hearts');
  pos.memory.lastSlapSuit = 'diamonds';
  assert.equal(knownSlap(pos.memory, pos.seen, 'hearts'), true);
  assert.equal(slapGuard(pos.seen, pos.memory, 'hearts-3', legalOf(pos.seen)), 'diamonds-4');
  for (const c of configs()) {
    for (let seed = 1; seed <= 10; seed++) {
      // The guard only changes a lead into a known missing suit, so the full decision never leads hearts.
      const d = chooseCardDetail(pos.seen, pos.memory, c.persona, seededRng(seed));
      const id = d.action?.type === 'playCard' ? d.action.cardId : '';
      assert.notEqual(id.split('-')[0], 'hearts', `${c.name} seed ${seed}`);
    }
  }
});

test('9bn: a repeat lead with no card of the last slapping suit goes to the safest other suit, lowest card first', () => {
  const pos = position({
    order: ORDER4, me: 'p1', leader: 'p1', turn: 'p1', level: 'normal',
    hands: { p1: cards('hearts-3', 'spades-12', 'clubs-7'), p2: cards('diamonds-2'), p3: cards('diamonds-3'), p4: cards('diamonds-5') },
    events: [START],
  });
  pos.memory.voids.p2!.add('hearts');
  pos.memory.slappedLeads.add('hearts');
  pos.memory.lastSlapSuit = 'diamonds';
  const picked = slapGuard(pos.seen, pos.memory, 'hearts-3', legalOf(pos.seen));
  const suit = picked.split('-')[0] as 'spades' | 'clubs';
  assert.ok(suit === 'spades' || suit === 'clubs', `a safe suit, got ${picked}`);
  assert.equal(knownSlap(pos.memory, pos.seen, suit), false);
  const other = suit === 'spades' ? 'clubs' : 'spades';
  assert.ok(leadRisk(pos.memory, pos.seen, suit) <= leadRisk(pos.memory, pos.seen, other), 'the lower lead risk');
  assert.equal(picked, suit === 'spades' ? 'spades-12' : 'clubs-7', 'lowest card of that suit');
});

// ---- 9bn.D.3: allowed the first time ----

test('9bt.E.1: a first lead into a known missing suit is redirected when a safe suit is held (not last two, not a repeat)', () => {
  const pos = position({
    order: ORDER4, me: 'p1', leader: 'p1', turn: 'p1', level: 'normal',
    hands: { p1: cards('hearts-3', 'spades-5'), p2: cards('clubs-2'), p3: cards('clubs-3'), p4: cards('clubs-5') },
    events: [START],
  });
  pos.memory.voids.p2!.add('hearts');
  assert.equal(pos.memory.slappedLeads.size, 0);
  assert.equal(slapGuard(pos.seen, pos.memory, 'hearts-3', legalOf(pos.seen)), 'spades-5');
});

// ---- 9bn.D.4: memory ----

test('9bn: memory records a slap on my lead and the slapper\'s suit, and clears them at the next round', () => {
  const pos = position({
    order: ORDER4, me: 'p1', leader: 'p1', turn: 'p1', level: 'normal',
    hands: { p1: cards('spades-5'), p2: cards('clubs-2'), p3: cards('clubs-3'), p4: cards('clubs-5') },
    events: [
      START,
      { type: 'cardPlayed', player: 'p1', card: standard('hearts-3') },
      { type: 'cardPlayed', player: 'p2', card: standard('spades-9') },
      { type: 'slapped', slapper: 'p2', slapped: 'p1', cardsPickedUp: 2 },
    ],
  });
  assert.equal(pos.memory.slappedLeads.has('hearts'), true);
  assert.equal(pos.memory.lastSlapSuit, 'spades');
  remember(pos.memory, [{ type: 'roundStarted', round: 2, dealer: 'p1', ultimate: false }], seededRng(1));
  assert.equal(pos.memory.slappedLeads.size, 0);
  assert.equal(pos.memory.lastSlapSuit, null);
});

test('9bn: a slap on a lead that was not mine adds nothing to slappedLeads', () => {
  const pos = position({
    order: ORDER4, me: 'p1', leader: 'p2', turn: 'p1', level: 'normal',
    hands: { p1: cards('spades-5'), p2: cards('clubs-2'), p3: cards('clubs-3'), p4: cards('clubs-5') },
    events: [
      START,
      { type: 'cardPlayed', player: 'p2', card: standard('hearts-3') },
      { type: 'cardPlayed', player: 'p3', card: standard('spades-9') },
      { type: 'slapped', slapper: 'p3', slapped: 'p1', cardsPickedUp: 2 },
    ],
  });
  assert.equal(pos.memory.slappedLeads.size, 0);
  assert.equal(pos.memory.lastSlapSuit, 'spades');
});

test('9bn: the guard is not used by Easy', () => {
  const pos = position({
    order: ORDER2, me: 'p1', leader: 'p1', turn: 'p1', level: 'easy',
    hands: { p1: cards('hearts-3', 'spades-5'), p2: cards('clubs-2', 'clubs-4', 'clubs-9') },
    events: [START],
  });
  pos.memory.voids.p2!.add('hearts');
  // Easy keeps its own choice (the guard is not called); it must still be a legal card.
  const d = chooseCardDetail(pos.seen, pos.memory, { level: 'easy', personality: 'counter' }, seededRng(1));
  assert.equal(d.action?.type, 'playCard');
});

// ---- 9bp.M: testbed slap modes (setSlapModeForTest; the game never sets it) ----

test('9bp.M: the default (topTwo) never slaps with a card that has two higher cards of its suit (30 seeds)', () => {
  // Me (p1): no clubs. p2 led clubs-2. Hearts 5 has two higher hearts (10, Q): the default must not pick it.
  const persona: Persona = { level: 'hard', personality: 'counter', style: 'people', play: 'schemer' };
  try {
    setSlapModeForTest('topTwo');
    for (let seed = 1; seed <= 30; seed++) {
      const pos = position({
        order: ORDER4, me: 'p1', leader: 'p2', turn: 'p1', level: 'hard', personality: 'counter',
        plays: [{ player: 'p2', cardId: 'clubs-2' }],
        hands: {
          p1: cards('hearts-5', 'hearts-10', 'hearts-12', 'spades-3'),
          p2: cards('clubs-9', 'diamonds-4'),
          p3: cards('clubs-4', 'spades-7'),
          p4: cards('clubs-5', 'spades-9'),
        },
        events: [START],
      });
      const d = chooseCardDetail(pos.seen, pos.memory, persona, seededRng(seed));
      assert.equal(d.action?.type, 'playCard');
      const id = d.action?.type === 'playCard' ? d.action.cardId : '';
      assert.notEqual(id, 'hearts-5', `seed ${seed}`);
      assert.ok(legalOf(pos.seen).has(id), `seed ${seed} legal`);
    }
  } finally {
    setSlapModeForTest('search');
  }
});

test('9bp.M: rule plays the rule card (highest, alone bonus) on a slap; a classic Hard seat is not affected', () => {
  const hands = {
    p1: cards('hearts-5', 'hearts-10', 'hearts-12', 'spades-3'),
    p2: cards('clubs-9', 'diamonds-4'),
    p3: cards('clubs-4', 'spades-7'),
    p4: cards('clubs-5', 'spades-9'),
  };
  const make = (): Position => position({
    order: ORDER4, me: 'p1', leader: 'p2', turn: 'p1', level: 'hard', personality: 'counter',
    plays: [{ player: 'p2', cardId: 'clubs-2' }], hands, events: [START],
  });
  const styled: Persona = { level: 'hard', personality: 'counter', style: 'people', play: 'folder' };
  const classic: Persona = { level: 'hard', personality: 'counter' };
  try {
    setSlapModeForTest('rule');
    const pos = make();
    const d = chooseCardDetail(pos.seen, pos.memory, styled, seededRng(1));
    assert.equal(d.action?.type === 'playCard' ? d.action.cardId : '', 'hearts-12');
    // Classic Hard is not a styled seat, so the test switch never reaches it: same action under any mode.
    setSlapModeForTest('search');
    const base = chooseCardDetail(make().seen, make().memory, classic, seededRng(7));
    setSlapModeForTest('rule');
    const again = chooseCardDetail(make().seen, make().memory, classic, seededRng(7));
    assert.deepEqual(again.action, base.action);
  } finally {
    setSlapModeForTest('topTwo');
  }
});

test('9bp.N: a Classic Hard seat with the default never slaps a card with two higher cards of its suit (30 seeds)', () => {
  // Same hand as above: hearts-5 has two higher hearts held (10, Q). Classic Hard has no play style.
  const classic: Persona = { level: 'hard', personality: 'counter' };
  try {
    setSlapModeForTest('topTwo');
    for (let seed = 1; seed <= 30; seed++) {
      const pos = position({
        order: ORDER4, me: 'p1', leader: 'p2', turn: 'p1', level: 'hard', personality: 'counter',
        plays: [{ player: 'p2', cardId: 'clubs-2' }],
        hands: {
          p1: cards('hearts-5', 'hearts-10', 'hearts-12', 'spades-3'),
          p2: cards('clubs-9', 'diamonds-4'),
          p3: cards('clubs-4', 'spades-7'),
          p4: cards('clubs-5', 'spades-9'),
        },
        events: [START],
      });
      const d = chooseCardDetail(pos.seen, pos.memory, classic, seededRng(seed));
      const id = d.action?.type === 'playCard' ? d.action.cardId : '';
      assert.ok(legalOf(pos.seen).has(id), `seed ${seed} legal`);
      assert.notEqual(id, 'hearts-5', `seed ${seed}`);
    }
  } finally {
    setSlapModeForTest('topTwo');
  }
});

test('9bp.N: the test-only search mode, limited to one style, leaves Classic Hard on topTwo', () => {
  const classic: Persona = { level: 'hard', personality: 'counter' };
  const hands = {
    p1: cards('hearts-5', 'hearts-10', 'hearts-12', 'spades-3'),
    p2: cards('clubs-9', 'diamonds-4'),
    p3: cards('clubs-4', 'spades-7'),
    p4: cards('clubs-5', 'spades-9'),
  };
  const make = (): Position => position({
    order: ORDER4, me: 'p1', leader: 'p2', turn: 'p1', level: 'hard', personality: 'counter',
    plays: [{ player: 'p2', cardId: 'clubs-2' }], hands, events: [START],
  });
  try {
    setSlapModeForTest('search', new Set(['folder']));
    const pos = make();
    const d = chooseCardDetail(pos.seen, pos.memory, classic, seededRng(3));
    // The default is topTwo for everyone; the test switch only reaches the styled seats it names.
    assert.notEqual(d.action?.type === 'playCard' ? d.action.cardId : '', 'hearts-5');
  } finally {
    setSlapModeForTest('topTwo');
  }
});
