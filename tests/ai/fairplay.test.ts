// CODE.md 9m.1 rule 4 (fairplay.test.ts): at every decision of a computer seat, shuffle every card the bot
// cannot see (other hands, the cards still to deal, the hidden decks, the waste pile) with a different seed,
// keep every pile's size, and check that the bot makes the same move. A bot that used a hidden card would
// fail here.
//
// CODE.md 9bh.B.2 (3.8.0 checks): the five versions below (base, Like people, trust, reading, grudges) read
// one shared set of 200 positions (tests/ai/sharedgames.ts), made once per run, instead of playing their own
// games. Each version asks its own question of the same positions. Like people is asked with its style set on
// the same position (the rules it reads are the same code path, so hidden cards must not matter there either).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seededRng } from '../../src/rules/rng.ts';
import { decide } from '../../src/ai/decide.ts';
import { beliefLines } from '../../src/ai/readout.ts';
import type { PlayerId } from '../../src/session/types.ts';
import { fairPositions, FAIR_POSITION_COUNT, scrambled } from './sharedgames.ts';
import { playBotGame } from './botgame.ts';
import { slow } from '../slow.ts';
import { playStyle } from '../../src/ai/playstyles.ts';

export { scrambled };

test('the bot makes the same move whatever the hidden cards are (200 shared positions)', slow, () => {
  const positions = fairPositions();
  let changed = 0;
  for (const p of positions) {
    const real = decide(p.seen, p.memory, p.persona, seededRng(99));
    const fake = decide(p.seenFake, p.memory, p.persona, seededRng(99));
    if (JSON.stringify(real) !== JSON.stringify(fake)) changed++;
  }
  assert.equal(positions.length, FAIR_POSITION_COUNT);
  assert.equal(changed, 0, `${changed} of ${positions.length} decisions changed when hidden cards moved`);
});

// CODE.md 9az.4 (3.7.0): the same check for Like people. Its new rules read only public facts (counts, grudges,
// the log, my hand), so hidden cards must not change a move there either.
test('Like people: the move is the same whatever the hidden cards are (200 shared positions)', slow, () => {
  const positions = fairPositions();
  let changed = 0;
  for (const p of positions) {
    const style = { ...p.persona, style: 'people' as const };
    const real = decide(p.seen, p.memory, style, seededRng(99), {}, {});
    const fake = decide(p.seenFake, p.memory, style, seededRng(99), {}, {});
    if (JSON.stringify(real) !== JSON.stringify(fake)) changed++;
  }
  assert.equal(changed, 0, `${changed} of ${positions.length} decisions changed when hidden cards moved`);
});

// CODE.md 9at.3 (3.4.0): the same check with trust on. Trust is replayed from the public log and the
// bot's own view, so hidden cards must still not change a move. Trust must change some moves, or the check
// would prove nothing.
test('with trust on, the bot makes the same move whatever the hidden cards are (200 shared positions)', slow, () => {
  const positions = fairPositions();
  let changed = 0;
  let influenced = 0;
  for (const p of positions) {
    const real = decide(p.seen, p.memory, p.persona, seededRng(99), p.trust);
    const fake = decide(p.seenFake, p.memory, p.persona, seededRng(99), p.trustFake);
    if (JSON.stringify(real) !== JSON.stringify(fake)) changed++;
    const plain = decide(p.seen, p.memory, p.persona, seededRng(99), {});
    if (JSON.stringify(real) !== JSON.stringify(plain)) influenced++;
  }
  assert.equal(changed, 0, `${changed} of ${positions.length} decisions changed when hidden cards moved`);
  assert.ok(influenced > 0, 'trust never changed a move, so the check proves nothing');
});

test('scrambling keeps every pile the same size and the bot\'s own hand', () => {
  playBotGame({
    players: 3,
    levels: ['normal'],
    rounds: 1,
    seed: 5150,
    onDecision: ({ session, seen }) => {
      const copy = scrambled(session, seen.me, 9);
      for (const p of session.order) {
        const before = (session.play ? session.play.hands : session.hands)[p] ?? [];
        const after = (copy.play ? copy.play.hands : copy.hands)[p] ?? [];
        assert.equal(after.length, before.length);
        if (p === seen.me) assert.deepEqual(after.map((c) => c.id), before.map((c) => c.id));
      }
    },
  });
});

// CODE.md 9at.1 item 1 and 9aw.3 step 2 (3.3.0): with reading on, the move AND the hidden readout text
// (what a computer player believes about the others) are the same whatever the hidden cards are. The
// readout is built from the same memory and public view as the move, so it must not change either.
test('with reading on, the move and the readout text are the same whatever the hidden cards are (200 shared positions)', slow, () => {
  const positions = fairPositions();
  let changed = 0;
  let readoutChanged = 0;
  let readoutLines = 0;
  const nameOf = (p: PlayerId): string => p;
  for (const p of positions) {
    const real = decide(p.seen, p.memory, p.persona, seededRng(99));
    const fake = decide(p.seenFake, p.memory, p.persona, seededRng(99));
    if (JSON.stringify(real) !== JSON.stringify(fake)) changed++;
    if (p.persona.level !== 'easy') {
      const a = beliefLines(p.memory, p.seen, seededRng(1), nameOf);
      const b = beliefLines(p.memory, p.seenFake, seededRng(1), nameOf);
      readoutLines += a.length;
      if (JSON.stringify(a) !== JSON.stringify(b)) readoutChanged++;
    }
  }
  assert.equal(changed, 0, `${changed} of ${positions.length} decisions changed when hidden cards moved`);
  assert.equal(readoutChanged, 0, `${readoutChanged} readouts changed when hidden cards moved`);
  assert.ok(readoutLines > 0, 'the readout never showed a belief, so the check proves nothing');
});

// 3.5.0 (CODE.md 9at.4 step 4): grudges and the human timing. Grudges are worked out from public events only,
// and the think time reads only the decision's effort and stakes, so hidden cards must change neither.
test('with grudges, the move and its think time are the same whatever the hidden cards are (200 shared positions)', slow, async () => {
  const { rivalOf } = await import('../../src/ai/grudge.ts');
  const { thinkMs } = await import('../../src/ai/persona.ts');
  const positions = fairPositions();
  let changed = 0;
  let rivals = 0;
  for (const p of positions) {
    const real = decide(p.seen, p.memory, p.persona, seededRng(77), p.trust, p.grudges);
    const fake = decide(p.seenFake, p.memory, p.persona, seededRng(77), p.trustFake, p.grudges);
    const thinkReal = real ? thinkMs(real.think, 'normal', seededRng(5), real.effort ?? 0, real.stakes ?? false) : null;
    const thinkFake = fake ? thinkMs(fake.think, 'normal', seededRng(5), fake.effort ?? 0, fake.stakes ?? false) : null;
    if (JSON.stringify(real) !== JSON.stringify(fake) || thinkReal !== thinkFake) changed++;
    if (rivalOf(p.grudges, p.seen.session.order) !== null) rivals++;
  }
  assert.equal(changed, 0, `${changed} of ${positions.length} decisions or think times changed when hidden cards moved`);
  assert.ok(rivals > 0, 'no rival ever formed, so the check proves nothing about grudges');
});

// CODE.md 9bm.E.1 (4.1.0): the four play styles. The style layer reads only the seat's view, memory and hand,
// so hidden cards must not change a styled move either.
test('play styles: the move is the same whatever the hidden cards are (200 shared positions, each style)', slow, () => {
  const positions = fairPositions();
  for (const id of ['schemer', 'speedster', 'folder', 'crafty', 'tortoise'] as const) {
    const base = playStyle(id).base;
    const persona = { level: base, personality: 'counter' as const, style: 'people' as const, play: id };
    let changed = 0;
    for (const p of positions) {
      const real = decide(p.seen, p.memory, persona, seededRng(99), {}, {});
      const fake = decide(p.seenFake, p.memory, persona, seededRng(99), {}, {});
      if (JSON.stringify(real) !== JSON.stringify(fake)) changed++;
    }
    assert.equal(changed, 0, `${id}: ${changed} of ${positions.length} decisions changed when hidden cards moved`);
  }
});
