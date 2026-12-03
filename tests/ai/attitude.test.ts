// CODE.md 9bf (3.9.0): attitude. Mood (grudge.ts moodOf), grudge weights and fade, taunt lines and their
// targets (react.ts attitudeFor), the rival dealer and refusal chance (moves.ts), and the phrase list.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GRUDGE_TUNING, grudgesFrom, moodOf } from '../../src/ai/grudge.ts';
import { attitudeFor, COCKY_LINES, DEAL_LINES, GRUDGE_LINES, SLAP_TAUNTS, SORE_LINES } from '../../src/ai/react.ts';
import { chooseDealer, refuseChance, REFUSE_CHANCE } from '../../src/ai/moves.ts';
import { PERSONALITY_WEIGHTS, type Persona } from '../../src/ai/persona.ts';
import { seededRng } from '../../src/rules/rng.ts';
import type { Session, SessionEvent } from '../../src/session/types.ts';
import type { AiSeen } from '../../src/ai/seen.ts';
import { readFileSync } from 'node:fs';

const PHRASES = readFileSync(new URL('../../src/content/catch-phrases.md', import.meta.url), 'utf8')
  .split('\n')
  .filter((l) => l.startsWith('- '))
  .map((l) => l.slice(2));
const normal: Persona = { level: 'normal', personality: 'careful' };
const windup: Persona = { level: 'normal', personality: 'windup' };
const ORDER = ['p1', 'p2', 'p3'];

function fakeSession(over: Partial<Session>): Session {
  return { order: ORDER, scores: { p1: 0, p2: 0, p3: 0 }, rounds: [{}, {}] as never[], round: 3, phase: 'chooseLeader', previous: null, ...over } as unknown as Session;
}

test('mood: won last round is cocky; lost last round is sore (the last round decides)', () => {
  assert.equal(moodOf(fakeSession({ previous: { winner: 'p1', loser: 'p2' } }), 'p1'), 'cocky');
  assert.equal(moodOf(fakeSession({ previous: { winner: 'p2', loser: 'p1' } }), 'p1'), 'sore');
  // First on points alone would say cocky, but the last round was lost, so sore.
  assert.equal(moodOf(fakeSession({ previous: { winner: 'p2', loser: 'p1' }, scores: { p1: 30, p2: 5, p3: 5 } }), 'p1'), 'sore');
});

test('mood: first or last on points alone after 2 or more rounds; level otherwise', () => {
  const first = fakeSession({ previous: { winner: 'p2', loser: 'p3' }, scores: { p1: 30, p2: 5, p3: 5 } });
  assert.equal(moodOf(first, 'p1'), 'cocky');
  const last = fakeSession({ previous: { winner: 'p2', loser: 'p3' }, scores: { p1: 0, p2: 9, p3: 5 } });
  assert.equal(moodOf(last, 'p1'), 'sore');
  // Tied on points: level.
  assert.equal(moodOf(fakeSession({ previous: { winner: 'p2', loser: 'p3' }, scores: { p1: 9, p2: 9, p3: 1 } }), 'p1'), 'level');
  // Only one round played: points do not count.
  assert.equal(moodOf(fakeSession({ rounds: [{}] as never[], previous: { winner: 'p2', loser: 'p3' }, scores: { p1: 30, p2: 5, p3: 5 } }), 'p1'), 'level');
});

test('grudge: a slap that makes me pick up 4 or more counts 1.5; a smaller pick-up counts 1', () => {
  const slap = (n: number): SessionEvent => ({ type: 'slapped', slapper: 'p2', slapped: 'p1', cardsPickedUp: n });
  assert.equal(grudgesFrom([slap(2)], 'p1', ORDER).p2, GRUDGE_TUNING.slap);
  assert.equal(grudgesFrom([slap(4)], 'p1', ORDER).p2, GRUDGE_TUNING.slapBig);
  assert.equal(GRUDGE_TUNING.slapBig, 1.5);
});

test('grudge: fades to 0.85 each new round (was 0.7)', () => {
  assert.equal(GRUDGE_TUNING.fade, 0.85);
  const events: SessionEvent[] = [
    { type: 'slapped', slapper: 'p2', slapped: 'p1', cardsPickedUp: 2 },
    { type: 'roundStarted', round: 2, dealer: 'p1', ultimate: false },
  ];
  assert.ok(Math.abs((grudgesFrom(events, 'p1', ORDER).p2 ?? 0) - 0.85) < 1e-9);
});

test('taunts: a slap on a person names that person in a {name} line, and only then', () => {
  let named = 0;
  for (let s = 1; s <= 400; s++) {
    const r = attitudeFor({ type: 'slapped', slapper: 'p1', slapped: 'p2', cardsPickedUp: 2 }, 'p1', ['p2'], normal, seededRng(s), PHRASES, { mood: 'level', rival: null });
    if (!r) continue;
    const text = PHRASES[r.index]!;
    if (text.includes('{name}')) {
      named++;
      assert.equal(r.about, 'p2');
    } else {
      assert.equal(r.about, undefined);
    }
  }
  assert.ok(named > 0);
});

test('taunts: a slap on a computer gets no attitude line', () => {
  for (let s = 1; s <= 100; s++) {
    assert.equal(attitudeFor({ type: 'slapped', slapper: 'p1', slapped: 'p3', cardsPickedUp: 2 }, 'p1', ['p2'], normal, seededRng(s), PHRASES, { mood: 'level', rival: null }), null);
  }
});

test('mood: a cocky computer that goes out first sometimes brags, and a level one never does', () => {
  const out: SessionEvent = { type: 'playerOut', player: 'p1', place: 1 };
  let cocky = 0;
  let level = 0;
  for (let s = 1; s <= 400; s++) {
    const c = attitudeFor(out, 'p1', ['p2'], normal, seededRng(s), PHRASES, { mood: 'cocky', rival: null });
    if (c && COCKY_LINES.includes(PHRASES[c.index]!)) cocky++;
    if (attitudeFor(out, 'p1', ['p2'], normal, seededRng(s), PHRASES, { mood: 'level', rival: null })) level++;
  }
  assert.ok(cocky > 100 && cocky < 300, `cocky ${cocky}`);
  assert.equal(level, 0);
});

test('mood: a sore computer that loses the round complains; the complaint names the winner only if a person', () => {
  const lost: SessionEvent = { type: 'roundEnded', finishingOrder: ['p2', 'p3', 'p1'], loser: 'p1', sharedSecondLast: null, forfeitedBy: null } as unknown as SessionEvent;
  let sore = 0;
  for (let s = 1; s <= 400; s++) {
    const r = attitudeFor(lost, 'p1', ['p2'], normal, seededRng(s), PHRASES, { mood: 'sore', rival: null });
    if (!r) continue;
    sore++;
    assert.ok(SORE_LINES.includes(PHRASES[r.index]!));
    if (PHRASES[r.index]!.includes('{name}')) assert.equal(r.about, 'p2');
  }
  assert.ok(sore > 100, `sore ${sore}`);
});

test('grudge lines: a person slapping a computer starts a grudge line that names the slapper', () => {
  let named = 0;
  for (let s = 1; s <= 400; s++) {
    const r = attitudeFor({ type: 'slapped', slapper: 'p2', slapped: 'p1', cardsPickedUp: 2 }, 'p1', ['p2'], windup, seededRng(s), PHRASES, { mood: 'level', rival: null });
    if (!r) continue;
    if (GRUDGE_LINES.includes(PHRASES[r.index]!)) {
      assert.equal(r.about, 'p2');
      named++;
    }
  }
  assert.ok(named > 0);
});

test('deal line: the rival I made deal is told so (every time)', () => {
  const dealt: SessionEvent = { type: 'dealerChosen', by: 'p1', dealer: 'p2' };
  for (let s = 1; s <= 50; s++) {
    const r = attitudeFor(dealt, 'p1', ['p2'], normal, seededRng(s), PHRASES, { mood: 'level', rival: 'p2' });
    assert.ok(r && DEAL_LINES.includes(PHRASES[r.index]!));
    assert.equal(r.about, 'p2');
  }
  assert.equal(attitudeFor(dealt, 'p1', ['p2'], normal, seededRng(1), PHRASES, { mood: 'level', rival: null }), null);
});

test('chances: the windup personality taunts more often than careful (slap on a person)', () => {
  const count = (p: Persona): number => {
    let n = 0;
    for (let s = 1; s <= 1000; s++) if (attitudeFor({ type: 'slapped', slapper: 'p1', slapped: 'p2', cardsPickedUp: 2 }, 'p1', ['p2'], p, seededRng(s), PHRASES, { mood: 'level', rival: null })) n++;
    return n;
  };
  assert.ok(count(windup) > count(normal));
  assert.ok(PERSONALITY_WEIGHTS.windup.reactRate > 0);
});

test('phrases: every attitude line is in the list (so it is sent, not dropped)', () => {
  for (const line of [...SLAP_TAUNTS, ...COCKY_LINES, ...SORE_LINES, ...GRUDGE_LINES, ...DEAL_LINES]) {
    assert.ok(PHRASES.includes(line), line);
  }
});

test('payback: the rival deals about 85% of the time when I win the round (70% forced, rest weighted)', () => {
  const seen = { me: 'p1', session: fakeSession({ scores: { p1: 0, p2: 0, p3: 0 } }) } as unknown as AiSeen;
  const grudges = { p2: 3 };
  let rival = 0;
  for (let s = 1; s <= 1000; s++) {
    const a = chooseDealer(seen, seededRng(s), grudges);
    if (a.type === 'chooseDealer' && a.dealer === 'p2') rival++;
  }
  // 0.7 to pick the rival, plus the weighted pick (one of two others, so about 0.3 × 0.5 more): about 85%.
  assert.ok(rival > 780 && rival < 900, `rival ${rival}`);
  // No rival (grudge under 2): as before, never forced to the rival.
  const none = chooseDealer(seen, seededRng(3), { p2: 1 });
  assert.equal(none.type, 'chooseDealer');
});

test('payback: refusal chance is at least 0.5 + 0.1 × grudge (max 0.8) and +0.1 while sore', () => {
  const seen = { me: 'p1', session: fakeSession({}) } as unknown as AiSeen;
  assert.equal(refuseChance(seen, normal, 'p2', {}), REFUSE_CHANCE.careful);
  assert.ok(Math.abs(refuseChance(seen, normal, 'p2', { p2: 2 }) - 0.7) < 1e-9);
  assert.equal(refuseChance(seen, normal, 'p2', { p2: 10 }), 0.8);
  const sore = { me: 'p1', session: fakeSession({ previous: { winner: 'p2', loser: 'p1' } }) } as unknown as AiSeen;
  assert.ok(Math.abs(refuseChance(sore, normal, 'p2', { p2: 2 }) - 0.8) < 1e-9);
});
