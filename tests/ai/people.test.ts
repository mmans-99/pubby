// CODE.md 9az (3.7.0): the Classic / Like people switch, and each Like people rule. Classic must not change:
// the golden and regress tests (regress.test.ts, Easy golden) are the check for that.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seededRng } from '../../src/rules/rng.ts';
import { chooseCard, choosePeekAnswer, chooseCallVote, chooseTakeAnswer } from '../../src/ai/moves.ts';
import { PEOPLE_PERSONALITIES, PEOPLE_TUNING, attackLeadChance, boldLeadsHigh, dangerTop, jokerEscapes, leadsFromMiddle, normalizeStyle, isPeoplePlay, peopleAskReady } from '../../src/ai/people.ts';
import { PERSONALITIES, randomPersona, thinkMs } from '../../src/ai/persona.ts';
import { aiStyle, setAiStyle } from '../../src/ai/style.ts';
import type { Persona, Personality } from '../../src/ai/persona.ts';
import { cards, position } from './position.ts';

const ORDER = ['p1', 'p2', 'p3', 'p4'];
const START = { type: 'roundStarted' as const, round: 1, dealer: 'p1', ultimate: false };

/** Me (p1) on the lead with five hearts (2 to 6); the others hold four cards each in other suits. */
function leadPos(o: { style?: 'classic' | 'people'; level?: 'normal' | 'hard' | 'easy'; personality?: Personality } = {}) {
  return position({
    order: ORDER,
    me: 'p1',
    hands: {
      p1: cards('hearts-2', 'hearts-3', 'hearts-4', 'hearts-5', 'hearts-6'),
      p2: cards('clubs-2', 'clubs-3', 'clubs-4', 'clubs-5'),
      p3: cards('spades-2', 'spades-3', 'spades-4', 'spades-5'),
      p4: cards('diamonds-2', 'diamonds-3', 'diamonds-4', 'diamonds-5'),
    },
    leader: 'p1',
    turn: 'p1',
    events: [START],
    level: o.level ?? 'normal',
    personality: o.personality ?? 'counter',
    style: o.style,
  });
}

const drawsOf = <T>(n: number, f: (r: () => number) => T): T[] => {
  const r = seededRng(11);
  return Array.from({ length: n }, () => f(r));
};

// ---- The switch (9az.1) ----

test('an unknown or missing style is Classic', () => {
  assert.equal(normalizeStyle(undefined), 'classic');
  assert.equal(normalizeStyle(null), 'classic');
  assert.equal(normalizeStyle('loud'), 'classic');
  assert.equal(normalizeStyle('people'), 'people');
});

test('the style is Classic until it is switched, and can be switched back', () => {
  assert.equal(aiStyle(), 'classic');
  setAiStyle('people');
  assert.equal(aiStyle(), 'people');
  setAiStyle('loud' as never);
  assert.equal(aiStyle(), 'classic');
});

test('Like people only applies to Normal and Hard', () => {
  assert.equal(isPeoplePlay('people', 'normal'), true);
  assert.equal(isPeoplePlay('people', 'hard'), true);
  assert.equal(isPeoplePlay('people', 'easy'), false);
  assert.equal(isPeoplePlay('classic', 'normal'), false);
  assert.equal(isPeoplePlay(undefined, 'hard'), false);
});

// ---- Personalities (9az.2 item 4) ----

test('Classic draws only the four old personalities, with no style on the persona', () => {
  const ps = drawsOf(300, (r) => randomPersona('normal', r).personality);
  for (const p of ps) assert.ok((PERSONALITIES as readonly string[]).includes(p), p);
  assert.equal('style' in randomPersona('normal', seededRng(1)), false);
});

test('Like people Normal and Hard draw the three new personalities too, and keep the style', () => {
  const r = seededRng(5);
  const seen = new Set<Personality>();
  for (let i = 0; i < 400; i++) {
    const p = randomPersona('hard', r, 'people');
    assert.equal(p.style, 'people');
    seen.add(p.personality);
  }
  for (const p of PEOPLE_PERSONALITIES) assert.ok(seen.has(p), `${p} should be drawn`);
});

test('Like people Easy keeps the four old personalities (Easy stays a beginner)', () => {
  const r = seededRng(6);
  for (let i = 0; i < 300; i++) {
    const p = randomPersona('easy', r, 'people');
    assert.ok((PERSONALITIES as readonly string[]).includes(p.personality), p.personality);
    assert.equal(p.style, 'people');
  }
});

// ---- Human timing (9az.2 item 7) ----

test('forced moves: Classic keeps 0.3 to 0.7 s; Like people takes 0.6 to 1.4 s (9bg.B)', () => {
  const classic = drawsOf(1000, (r) => thinkMs('forced', 'normal', r, 0.3, false));
  const people = drawsOf(1000, (r) => thinkMs('forced', 'normal', r, 0.3, false, true));
  assert.ok(Math.min(...classic) >= 300 && Math.max(...classic) <= 700);
  assert.ok(Math.min(...people) >= 600 && Math.max(...people) <= 1400);
});

test('Like people thinks longer than Classic on a considered move, and never more than 6 s', () => {
  const classic = drawsOf(2000, (r) => thinkMs('hard', 'normal', r, 0.8, true));
  const people = drawsOf(2000, (r) => thinkMs('hard', 'normal', r, 0.8, true, true));
  const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  assert.ok(mean(people) > mean(classic), 'people should take longer');
  assert.ok(Math.max(...people) <= PEOPLE_TUNING.thinkCapMs);
  assert.ok(Math.max(...classic) <= 4000, 'Classic stays capped at 4 s');
  assert.ok(people.some((ms) => ms > 4000), 'the slow tail is longer than Classic');
});

test('the Like people think median is about 2 s on the model mix (calibration in people.ts)', () => {
  const r = seededRng(7);
  const out: number[] = [];
  for (let i = 0; i < 20000; i++) {
    if (r() < 0.3) { out.push(thinkMs('forced', 'normal', r, 0, false, true)); continue; }
    const effort = r() < 0.5 ? 0.3 : r() < 0.6 ? 0.8 : r();
    out.push(thinkMs('hard', 'normal', r, effort, r() < 0.2, true));
  }
  out.sort((a, b) => a - b);
  const median = out[Math.floor(out.length / 2)]!;
  assert.ok(median > 1800 && median < 2200, `median ${median}`);
});

// ---- Mixed leads, bold, joker escape (9az.2 items 1, 3, 4) ----
// The decisions are pure helpers in people.ts; leadCard in moves.ts calls them with its own risk and draw.

test('a middle lead needs a safe suit of 3+ cards and a roll under the chance', () => {
  assert.equal(leadsFromMiddle('counter', 0.1, 3, 0.1), true);
  assert.equal(leadsFromMiddle('counter', 0.1, 3, 0.2), false, 'counter rolls under 0.15 only');
  assert.equal(leadsFromMiddle('chancer', 0.1, 3, 0.2), true, 'chancer mixes more (0.25)');
  assert.equal(leadsFromMiddle('counter', 0.25, 5, 0), false, 'never on a risky suit');
  assert.equal(leadsFromMiddle('counter', 0.1, 2, 0), false, 'needs 3 cards');
});

test('Bold leads high only while the lead is low-risk', () => {
  assert.equal(boldLeadsHigh('bold', 0.2), true);
  assert.equal(boldLeadsHigh('bold', 0.35), false);
  assert.equal(boldLeadsHigh('counter', 0.1), false);
});

test('the joker escapes with 3+ cards when every lead is over 0.4', () => {
  assert.equal(jokerEscapes(3, [0.5, 0.45]), true);
  assert.equal(jokerEscapes(2, [0.5, 0.5]), false, 'needs 3 cards');
  assert.equal(jokerEscapes(3, [0.5, 0.3]), false, 'one safe lead is enough to keep it');
});

test('Classic never takes these decisions (the style is checked first)', () => {
  // The helpers say yes for Classic inputs too, so leadCard must not call them unless the style is people.
  assert.equal(isPeoplePlay(undefined, 'normal'), false);
  assert.equal(isPeoplePlay('classic', 'hard'), false);
});

// ---- Watching (9az.2 item 6) ----

function peekSeen(viewer: 'p2', style: 'classic' | 'people' = 'people') {
  const pos = leadPos({ style });
  const seen = { ...pos.seen, session: { ...pos.seen.session, peeks: [{ viewer, target: 'p1', showing: false }] } };
  return { seen, persona: pos.persona } as unknown as { seen: typeof pos.seen; persona: Persona };
}

test('Like people agrees to a watch request from anyone who is not a rival', () => {
  const { seen, persona } = peekSeen('p2');
  const persona2: Persona = { ...persona, style: 'people' };
  for (const roll of [0, 0.5, 0.99]) {
    const a = choosePeekAnswer(seen, persona2, () => roll, {});
    assert.ok(a && a.type === 'answerPeek' && a.accept === true, `roll ${roll}`);
  }
});

test('Like people refuses a rival about half the time', () => {
  const { seen, persona } = peekSeen('p2');
  const persona2: Persona = { ...persona, style: 'people' };
  const rival = { p2: PEOPLE_TUNING.watchRivalGrudge };
  const low = choosePeekAnswer(seen, persona2, () => 0, rival);
  const high = choosePeekAnswer(seen, persona2, () => 0.99, rival);
  assert.ok(low && low.type === 'answerPeek' && low.accept === false, 'refused at a low roll');
  assert.ok(high && high.type === 'answerPeek' && high.accept === true, 'agreed at a high roll');
});

test('Classic watch answer is unchanged: agrees 75% of the time', () => {
  const { seen, persona } = peekSeen('p2', 'classic');
  const agree = choosePeekAnswer(seen, persona, () => 0.1, { p2: 9 });
  const refuse = choosePeekAnswer(seen, persona, () => 0.9, {});
  assert.ok(agree && agree.type === 'answerPeek' && agree.accept === true);
  assert.ok(refuse && refuse.type === 'answerPeek' && refuse.accept === false);
});

// ---- Deal again (9az.2 item 5) ----

// 14 cards: average rank too low for the classic call (badness 0.19 under 0.25), but the danger is over the top
// quarter for 14 cards (7.83 against 6.94).
const WEAK_14 = ['clubs-10', 'diamonds-12', 'diamonds-8', 'clubs-4', 'spades-12', 'hearts-13', 'hearts-5', 'hearts-2', 'clubs-5', 'spades-11', 'clubs-13', 'diamonds-13', 'clubs-14', 'hearts-6'];

function callSeen(style: 'classic' | 'people') {
  const pos = leadPos({ style });
  const view = { ...pos.seen.view, canCallReshuffle: true, myHand: cards(...WEAK_14) };
  return { seen: { ...pos.seen, view } as typeof pos.seen, persona: pos.persona };
}

test('Like people always calls Deal again with a weak hand (9bg.A: no random roll)', () => {
  assert.ok(7.83 > dangerTop(14));
  const { seen, persona } = callSeen('people');
  const persona2: Persona = { ...persona, style: 'people' };
  for (const roll of [0.01, 0.5, 0.99]) {
    const call = chooseCallVote(seen, persona2, () => roll);
    assert.ok(call && call.type === 'callVote' && call.kind === 'reshuffle', `roll ${roll}`);
  }
});

test('Classic does not call Deal again on that hand', () => {
  const { seen, persona } = callSeen('classic');
  assert.equal(chooseCallVote(seen, persona, () => 0.1), null);
});

// ---- Take-cards answers (9an.2 and 9ay.F, Like people Bold refusal) ----

test('a Bold computer refuses a person it has slapped twice, while it holds 3+ cards', () => {
  const pos = position({
    order: ORDER,
    me: 'p1',
    hands: {
      p1: cards('hearts-2', 'hearts-3', 'hearts-4', 'hearts-5'),
      p2: cards('clubs-2', 'clubs-3', 'clubs-4', 'clubs-5'),
      p3: cards('spades-2', 'spades-3'),
      p4: cards('diamonds-2', 'diamonds-3'),
    },
    leader: 'p2',
    turn: 'p1',
    events: [START],
    level: 'normal',
    personality: 'bold',
    style: 'people',
    takeRequests: [{ requester: 'p2', target: 'p1', agreed: false }],
  });
  pos.memory.iSlapped.p2 = PEOPLE_TUNING.boldRefuseSlaps;
  const refuse = chooseTakeAnswer(pos.seen, pos.memory, pos.persona, () => 0);
  assert.ok(refuse && refuse.type === 'answerTake' && refuse.accept === false);
});

// CODE.md 9bb (3.7.1): the rules added to Like people (asks later, attack leads, middle leads later in a round).

test('9bb.B: Like people asks only with a small hand and late enough after the gate', () => {
  assert.equal(peopleAskReady(PEOPLE_TUNING.askMaxCards, 10, 6), true, 'at the hand limit, 4 tricks after the gate');
  assert.equal(peopleAskReady(PEOPLE_TUNING.askMaxCards + 1, 10, 6), false, 'one card too many');
  assert.equal(peopleAskReady(3, 9, 6), false, 'not yet 4 tricks after the gate');
  assert.equal(peopleAskReady(2, 14, 14), false, 'the gate is per round, so late gates push asks later too');
});

test('9bb.C: attack lead chance by personality (Chancer and Bold have their own)', () => {
  assert.equal(attackLeadChance('counter'), PEOPLE_TUNING.attackLead);
  assert.equal(attackLeadChance('chancer'), PEOPLE_TUNING.attackLeadChancer);
  assert.equal(attackLeadChance('bold'), PEOPLE_TUNING.attackLeadBold);
});

test('9bb.D: middle leads are more frequent from trick 8 on, and unchanged before it', () => {
  // A roll of 0.2 lands between the early chance (0.15) and the late chance (0.27).
  assert.equal(leadsFromMiddle('counter', 0.1, 3, 0.2, 7), false, 'early in the round: 0.15');
  assert.equal(leadsFromMiddle('counter', 0.1, 3, 0.2, 8), true, 'trick 8 on: 0.27');
  assert.equal(leadsFromMiddle('counter', 0.1, 3, 0.3, 12), false, 'late but over 0.27');
  assert.equal(leadsFromMiddle('chancer', 0.1, 3, 0.3, 12), true, 'Chancer late: 0.35');
  assert.equal(leadsFromMiddle('chancer', 0.1, 3, 0.3, 7), false, 'Chancer early: 0.25');
  assert.equal(leadsFromMiddle('counter', 0.1, 3, 0.2), false, 'no trick given keeps the early chance');
});
