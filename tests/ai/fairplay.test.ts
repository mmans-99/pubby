// CODE.md 9m.1 rule 4 (fairplay.test.ts): at every decision of an all-computer
// game, shuffle every card the bot cannot see (other hands, the cards still to
// deal, the hidden decks, the waste pile) with a different seed, keep every
// pile's size, and check that the bot makes the same move. A bot that used a
// hidden card would fail here.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Card } from '../../src/rules/cards.ts';
import { seededRng, shuffle } from '../../src/rules/rng.ts';
import type { PlayerId, Session } from '../../src/session/types.ts';
import { decide } from '../../src/ai/decide.ts';
import { trustFrom } from '../../src/ai/trust.ts';
import { seenBy } from '../../src/ai/seen.ts';
import { playBotGame } from './botgame.ts';
import { beliefLines } from '../../src/ai/readout.ts';
import { slow } from '../slow.ts';

/**
 * The same session with every unseen card moved around (for the bot `me`).
 * Piles keep their sizes; the bot's own hand, the played cards and the log are unchanged.
 */
export function scrambled(full: Session, me: PlayerId, seed: number): Session {
  const rng = seededRng(seed);
  const handsSrc = full.play ? full.play.hands : full.deal ? full.deal.hands : full.hands;
  const hands: Record<string, readonly Card[]> = { ...handsSrc };
  const hidden: Record<string, readonly Card[]> = { ...full.hiddenDecks };
  const dealHidden: Record<string, readonly Card[]> = full.deal ? { ...full.deal.hiddenDecks } : {};
  const box: Record<string, readonly Card[]> = {
    remaining: full.deal?.remaining ?? [],
    waste: full.play?.wastePile ?? [],
  };

  const piles: [Record<string, readonly Card[]>, string][] = [];
  for (const p of full.order) if (p !== me && hands[p]) piles.push([hands, p]);
  for (const k of Object.keys(hidden)) piles.push([hidden, k]);
  for (const k of Object.keys(dealHidden)) piles.push([dealHidden, k]);
  if (full.deal) piles.push([box, 'remaining']);
  if (full.play) piles.push([box, 'waste']);

  const pool: Card[] = [];
  for (const [c, k] of piles) pool.push(...(c[k] ?? []));
  const mixed = shuffle(pool, rng);
  let at = 0;
  for (const [c, k] of piles) {
    const len = (c[k] ?? []).length;
    c[k] = mixed.slice(at, at + len);
    at += len;
  }

  return {
    ...full,
    hands: full.deal ? full.hands : hands,
    hiddenDecks: hidden,
    deal: full.deal ? { ...full.deal, remaining: box.remaining ?? [], hands, hiddenDecks: dealHidden } : null,
    play: full.play ? { ...full.play, hands, wastePile: box.waste ?? [] } : null,
  };
}

test('the bot makes the same move whatever the hidden cards are (at least 500 positions)', slow, () => {
  let positions = 0;
  let changed = 0;
  for (const n of [2, 3, 5, 8]) {
    for (let g = 0; g < 4; g++) {
      playBotGame({
        players: n,
        levels: ['normal', 'easy', 'hard'],
        rounds: 2,
        seed: 3000 + n * 10 + g,
        onDecision: ({ seen, memory, persona, session }) => {
          const seenAfter = scrambled(session, seen.me, 4242 + positions);
          const seenFake = seenBy(seenAfter, seen.me, session.log.length - seen.events.length);
          const real = decide(seen, memory, persona, seededRng(99));
          const fake = decide(seenFake, memory, persona, seededRng(99));
          if (JSON.stringify(real) !== JSON.stringify(fake)) changed++;
          positions++;
        },
      });
    }
  }
  assert.ok(positions >= 500, `only ${positions} positions checked`);
  assert.equal(changed, 0, `${changed} of ${positions} decisions changed when hidden cards moved`);
});

// CODE.md 9az.4 (3.7.0): the same check for Like people. Its new rules read only public facts (counts, grudges,
// the log, my hand), so hidden cards must not change a move there either.
test('Like people: the move is the same whatever the hidden cards are (at least 500 positions)', slow, () => {
  let positions = 0;
  let changed = 0;
  for (const n of [2, 3, 5, 8]) {
    for (let g = 0; g < 4; g++) {
      playBotGame({
        players: n,
        levels: ['normal', 'hard', 'easy'],
        rounds: 2,
        seed: 12000 + n * 10 + g,
        style: 'people',
        onDecision: ({ seen, memory, persona, session }) => {
          const seenAfter = scrambled(session, seen.me, 5151 + positions);
          const seenFake = seenBy(seenAfter, seen.me, session.log.length - seen.events.length);
          const real = decide(seen, memory, persona, seededRng(99), {}, {});
          const fake = decide(seenFake, memory, persona, seededRng(99), {}, {});
          if (JSON.stringify(real) !== JSON.stringify(fake)) changed++;
          positions++;
        },
      });
    }
  }
  assert.ok(positions >= 500, `only ${positions} positions checked`);
  assert.equal(changed, 0, `${changed} of ${positions} decisions changed when hidden cards moved`);
});

// CODE.md 9at.3 (3.4.0): the same check with trust on. Trust is replayed from the public log and the
// bot's own view, so hidden cards must still not change a move. Trust must change some moves, or the check
// would prove nothing.
test('with trust on, the bot makes the same move whatever the hidden cards are (at least 500 positions)', slow, () => {
  let positions = 0;
  let changed = 0;
  let influenced = 0;
  for (const n of [3, 5, 8]) {
    for (let g = 0; g < 16; g++) {
      playBotGame({
        players: n,
        levels: ['normal', 'easy', 'hard'],
        rounds: 2,
        seed: 7000 + n * 10 + g,
        people: { count: 2, style: 'reckless' },
        onDecision: ({ seen, memory, persona, session }) => {
          const events = session.log.map((entry) => entry.event);
          const trust = trustFrom(events, seen.me, session.order, seen);
          const seenAfter = scrambled(session, seen.me, 4242 + positions);
          const seenFake = seenBy(seenAfter, seen.me, session.log.length - seen.events.length);
          const trustFake = trustFrom(events, seen.me, session.order, seenFake);
          const real = decide(seen, memory, persona, seededRng(99), trust);
          const fake = decide(seenFake, memory, persona, seededRng(99), trustFake);
          if (JSON.stringify(real) !== JSON.stringify(fake)) changed++;
          const plain = decide(seen, memory, persona, seededRng(99), {});
          if (JSON.stringify(real) !== JSON.stringify(plain)) influenced++;
          positions++;
        },
      });
    }
  }
  assert.ok(positions >= 500, `only ${positions} positions checked`);
  assert.equal(changed, 0, `${changed} of ${positions} decisions changed when hidden cards moved`);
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
test('with reading on, the move and the readout text are the same whatever the hidden cards are (at least 500 positions)', slow, () => {
  let positions = 0;
  let changed = 0;
  let readoutChanged = 0;
  let readoutLines = 0;
  const nameOf = (p: PlayerId): string => p;
  for (const n of [3, 5, 8]) {
    for (let g = 0; g < 4; g++) {
      playBotGame({
        players: n,
        levels: ['normal', 'easy', 'hard'],
        rounds: 2,
        seed: 9100 + n * 10 + g,
        onDecision: ({ seen, memory, persona, session }) => {
          const seenAfter = scrambled(session, seen.me, 5151 + positions);
          const seenFake = seenBy(seenAfter, seen.me, session.log.length - seen.events.length);
          const real = decide(seen, memory, persona, seededRng(99));
          const fake = decide(seenFake, memory, persona, seededRng(99));
          if (JSON.stringify(real) !== JSON.stringify(fake)) changed++;
          if (persona.level !== 'easy') {
            const a = beliefLines(memory, seen, seededRng(1), nameOf);
            const b = beliefLines(memory, seenFake, seededRng(1), nameOf);
            readoutLines += a.length;
            if (JSON.stringify(a) !== JSON.stringify(b)) readoutChanged++;
          }
          positions++;
        },
      });
    }
  }
  assert.ok(positions >= 500, `only ${positions} positions checked`);
  assert.equal(changed, 0, `${changed} of ${positions} decisions changed when hidden cards moved`);
  assert.equal(readoutChanged, 0, `${readoutChanged} readouts changed when hidden cards moved`);
  assert.ok(readoutLines > 0, 'the readout never showed a belief, so the check proves nothing');
});

// 3.5.0 (CODE.md 9at.4 step 4): grudges and the human timing. Grudges are worked out from public events only,
// and the think time reads only the decision's effort and stakes, so hidden cards must change neither.
test('with grudges, the move and its think time are the same whatever the hidden cards are (at least 500 positions)', slow, async () => {
  const { grudgesFrom, rivalOf } = await import('../../src/ai/grudge.ts');
  const { thinkMs } = await import('../../src/ai/persona.ts');
  let positions = 0;
  let changed = 0;
  let rivals = 0;
  for (const n of [3, 5, 8]) {
    for (let g = 0; g < 16; g++) {
      playBotGame({
        players: n,
        levels: ['normal', 'hard', 'easy'],
        rounds: 2,
        seed: 9100 + n * 10 + g,
        people: { count: 2, style: 'reckless' },
        onDecision: ({ seen, memory, persona, session }) => {
          const events = session.log.map((entry) => entry.event);
          const grudges = grudgesFrom(events, seen.me, session.order);
          const trust = trustFrom(events, seen.me, session.order, seen);
          const seenAfter = scrambled(session, seen.me, 5151 + positions);
          const seenFake = seenBy(seenAfter, seen.me, session.log.length - seen.events.length);
          const trustFake = trustFrom(events, seen.me, session.order, seenFake);
          const real = decide(seen, memory, persona, seededRng(77), trust, grudges);
          const fake = decide(seenFake, memory, persona, seededRng(77), trustFake, grudges);
          const thinkReal = real ? thinkMs(real.think, 'normal', seededRng(5), real.effort ?? 0, real.stakes ?? false) : null;
          const thinkFake = fake ? thinkMs(fake.think, 'normal', seededRng(5), fake.effort ?? 0, fake.stakes ?? false) : null;
          if (JSON.stringify(real) !== JSON.stringify(fake) || thinkReal !== thinkFake) changed++;
          if (rivalOf(grudges, session.order) !== null) rivals++;
          positions++;
        },
      });
    }
  }
  assert.ok(positions >= 500, `only ${positions} positions checked`);
  assert.equal(changed, 0, `${changed} of ${positions} decisions or think times changed when hidden cards moved`);
  assert.ok(rivals > 0, 'no rival ever formed, so the check proves nothing about grudges');
});
