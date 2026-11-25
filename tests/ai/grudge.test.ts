// 3.5.0 (CODE.md 9at.4): grudges, the rival, the rival lines, and the human timing.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { seededRng } from '../../src/rules/rng.ts';
import type { PlayerId, SessionEvent } from '../../src/session/types.ts';
import { grudgesFrom, GRUDGE_TUNING, rivalOf } from '../../src/ai/grudge.ts';
import { fillRivalName, RIVAL_LINES, RIVAL_REFUSE_LINES, rivalReactionFor } from '../../src/ai/react.ts';
import { thinkMs, TIMING_CAP_MS } from '../../src/ai/persona.ts';

const ORDER: PlayerId[] = ['p1', 'p2', 'p3', 'p4'];
const slap = (slapper: PlayerId, slapped: PlayerId): SessionEvent =>
  ({ type: 'slapped', slapper, slapped, cardsPickedUp: 2 }) as SessionEvent;
const refused = (requester: PlayerId, target: PlayerId): SessionEvent =>
  ({ type: 'takeAnswered', requester, target, accepted: false }) as SessionEvent;
const took = (requester: PlayerId, target: PlayerId, count: number): SessionEvent =>
  ({ type: 'cardsTaken', requester, target, count }) as SessionEvent;
const roundStart = (): SessionEvent => ({ type: 'roundStarted', round: 1, dealer: 'p1', ultimate: false }) as SessionEvent;

function catchPhrases(): string[] {
  return readFileSync(new URL('../../src/content/catch-phrases.md', import.meta.url), 'utf8')
    .split('\n').filter((l) => l.startsWith('- ')).map((l) => l.slice(2).trim());
}

test('grudges: a slap by p2 that made me pick up is +1 against p2', () => {
  const g = grudgesFrom([slap('p2', 'p3')], 'p3', ORDER);
  assert.equal(g.p2, GRUDGE_TUNING.slap);
  assert.equal(g.p1, 0);
});

test('grudges: a slap I made, or one that did not hit me, does not count', () => {
  const g = grudgesFrom([slap('p3', 'p2'), slap('p2', 'p4')], 'p3', ORDER);
  assert.equal(g.p2, 0);
  assert.equal(g.p4, 0);
});

test('grudges: a refusal of my take-cards ask is +2 against the one who refused', () => {
  const g = grudgesFrom([refused('p3', 'p1')], 'p3', ORDER);
  assert.equal(g.p1, GRUDGE_TUNING.refuse);
});

test('grudges: a take of my cards is +0.5 only when I had 2 or fewer', () => {
  assert.equal(grudgesFrom([took('p2', 'p3', 2)], 'p3', ORDER).p2, GRUDGE_TUNING.takeMine);
  assert.equal(grudgesFrom([took('p2', 'p3', 5)], 'p3', ORDER).p2, 0);
});

test('grudges: each new round fades every grudge to the fade factor', () => {
  const g = grudgesFrom([slap('p2', 'p3'), roundStart()], 'p3', ORDER);
  assert.ok(Math.abs((g.p2 ?? 0) - GRUDGE_TUNING.slap * GRUDGE_TUNING.fade) < 1e-9);
  const twice = grudgesFrom([slap('p2', 'p3'), roundStart(), roundStart()], 'p3', ORDER);
  assert.ok(Math.abs((twice.p2 ?? 0) - GRUDGE_TUNING.slap * GRUDGE_TUNING.fade ** 2) < 1e-9);
});

test('grudges: rebuilt from the same log, they are the same (the driver caches by log length)', () => {
  const log = [slap('p2', 'p3'), refused('p3', 'p4'), roundStart(), took('p4', 'p3', 1)];
  assert.deepEqual(grudgesFrom(log, 'p3', ORDER), grudgesFrom([...log], 'p3', ORDER));
});

test('rival: none below the threshold, else the highest grudge, ties to the earlier seat', () => {
  assert.equal(rivalOf({ p2: GRUDGE_TUNING.rivalAt - 0.1 }, ORDER), null);
  assert.equal(rivalOf({ p2: 2, p4: 3 }, ORDER), 'p4');
  assert.equal(rivalOf({ p2: 2, p4: 2 }, ORDER), 'p2');
});

test('timing: without an effort the old times are used (Easy and taps)', () => {
  for (let seed = 1; seed <= 50; seed++) {
    const easy = thinkMs('easy', 'normal', seededRng(seed));
    assert.ok(easy >= 900 && easy <= 1800, `easy ${easy}`);
    const forced = thinkMs('forced', 'normal', seededRng(seed));
    assert.ok(forced >= 400 && forced <= 700, `forced ${forced}`);
  }
});

test('timing: a forced move takes 300 to 700 ms at effort 0, and 4 s is the cap after speed', () => {
  for (let seed = 1; seed <= 50; seed++) {
    const t = thinkMs('forced', 'normal', seededRng(seed), 0, false);
    assert.ok(t >= 300 && t <= 700, `forced ${t}`);
  }
  for (let seed = 1; seed <= 200; seed++) {
    const t = thinkMs('hard', 'relaxed', seededRng(seed), 1, true);
    assert.ok(t <= TIMING_CAP_MS, `capped ${t}`);
  }
});

test('timing: effort 0 is 500 to 1000 ms; effort 1 is 2300 to 2800 ms; stakes add 600 ms', () => {
  for (let seed = 1; seed <= 50; seed++) {
    const low = thinkMs('easy', 'normal', seededRng(seed), 0, false);
    assert.ok(low >= 500 && low <= 1000, `effort 0 ${low}`);
    const high = thinkMs('hard', 'normal', seededRng(seed), 1, false);
    assert.ok(high >= 2300 && high <= 2800, `effort 1 ${high}`);
    const stake = thinkMs('hard', 'normal', seededRng(seed), 0, true);
    assert.ok(stake >= 1100 && stake <= 1600, `stakes ${stake}`);
  }
});

test('timing: a hard stake with effort over 0.7 sometimes gives a long pause of 3 to 4 s', () => {
  // Effort 0.5 with a stake tops out near 2.5 s, so only the effort-over-0.7 rule can give a pause of 3 s or more.
  let lowLong = 0;
  let highLong = 0;
  for (let seed = 1; seed <= 400; seed++) {
    if (thinkMs('hard', 'normal', seededRng(seed), 0.5, true) >= 3000) lowLong++;
    if (thinkMs('hard', 'normal', seededRng(seed), 1, true) >= 3000) highLong++;
  }
  assert.equal(lowLong, 0);
  assert.ok(highLong > 0 && highLong < 400, `long pauses at effort 1: ${highLong} of 400`);
});

test('rival line: nothing when there is no rival, or the rival is not a person', () => {
  const phrases = catchPhrases();
  const e = slap('p3', 'p2');
  assert.equal(rivalReactionFor(e, 'p3', ['p2'], seededRng(1), phrases, null, 5), null);
  assert.equal(rivalReactionFor(e, 'p3', ['p1'], seededRng(1), phrases, 'p2', 5), null);
});

test('rival line: an event with the rival (my slap on them) gets a rival line at 0.4 + 0.1 × grudge', () => {
  const phrases = catchPhrases();
  const e = slap('p3', 'p2');
  let hits = 0;
  for (let seed = 1; seed <= 500; seed++) {
    const r = rivalReactionFor(e, 'p3', ['p2'], seededRng(seed), phrases, 'p2', 1);
    if (r !== null) {
      hits++;
      assert.ok(RIVAL_LINES.includes(phrases[r] ?? ''), `not a rival line: ${phrases[r]}`);
    }
  }
  const expected = 0.5; // grudge 1: 0.4 + 0.1
  assert.ok(Math.abs(hits / 500 - expected) < 0.07, `rival line share ${hits / 500}`);
});

test('rival line: a computer refusing the rival\'s ask uses the refusal lines', () => {
  const phrases = catchPhrases();
  const e = refused('p2', 'p3'); // p2 asked me (p3), I refused
  const seen = new Set<string>();
  for (let seed = 1; seed <= 300; seed++) {
    const r = rivalReactionFor(e, 'p3', ['p2'], seededRng(seed), phrases, 'p2', 4);
    if (r !== null) seen.add(phrases[r] ?? '');
  }
  assert.ok(seen.size > 0, 'some refusal line');
  for (const text of seen) assert.ok(RIVAL_REFUSE_LINES.includes(text), `not a refusal line: ${text}`);
});

test('rival line: an unrelated event gets no rival line', () => {
  const phrases = catchPhrases();
  for (let seed = 1; seed <= 100; seed++) {
    assert.equal(rivalReactionFor(slap('p1', 'p4'), 'p3', ['p2'], seededRng(seed), phrases, 'p2', 5), null);
  }
});

test('rival line: every rival line is in the computer-only phrase list (so the index lookup finds it)', () => {
  const phrases = catchPhrases();
  for (const text of [...RIVAL_LINES, ...RIVAL_REFUSE_LINES]) assert.ok(phrases.includes(text), `missing: ${text}`);
});

test('rival name: {name} is filled with the table name, and nothing else changes', () => {
  assert.equal(fillRivalName('Payback, {name}!!', 'Amy'), 'Payback, Amy!!');
  assert.equal(fillRivalName('Keep them, {name}', 'Ben'), 'Keep them, Ben');
  assert.equal(fillRivalName('Hurry up!!', 'Amy'), 'Hurry up!!');
});

