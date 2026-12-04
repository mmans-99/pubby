/**
 * 9aq.19 B (3.0.5): at the round end each phone plays only its own sound (trombone on the loser's
 * phone, fanfare or bells for everyone else, for its own place). Reads the sound queue (sfxLog).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { eventSounds, sfxClipLog, sfxLog, type Sfx } from '../../src/audio/sfx.ts';
import type { SessionEvent } from '../../src/session/types.ts';

/** A round-end batch: `out` lists players in the order they went out (place 1 first). */
function roundEnd(out: string[], extra: SessionEvent[] = []): SessionEvent[] {
  const playerOuts = out.map((player, i) => ({ type: 'playerOut', player, place: i + 1 }) as unknown as SessionEvent);
  return [...extra, ...playerOuts, { type: 'roundEnded', finishingOrder: out } as unknown as SessionEvent];
}

/** Plays the events on one phone and returns the sounds it played. */
function phoneHears(events: SessionEvent[], me: string | undefined): Sfx[] {
  sfxLog.length = 0;
  eventSounds(events, false, me);
  return [...sfxLog];
}

test('2 players: the winner hears only the fanfare, the loser only the trombone', () => {
  const ev = roundEnd(['ann', 'ben']);
  assert.deepEqual(phoneHears(ev, 'ann'), ['roundWinner']);
  assert.deepEqual(phoneHears(ev, 'ben'), ['lastPlace']);
});

test('4 players: the 2nd place phone hears only the bells, the last phone only the trombone, 1st only the fanfare', () => {
  const ev = roundEnd(['ann', 'ben', 'cat', 'dan']);
  assert.deepEqual(phoneHears(ev, 'ann'), ['roundWinner']);
  assert.deepEqual(phoneHears(ev, 'ben'), ['gotAway']);
  assert.deepEqual(phoneHears(ev, 'cat'), ['gotAway']);
  assert.deepEqual(phoneHears(ev, 'dan'), ['lastPlace']);
});

test('a slap ending: each phone still plays one sound, the loser the trombone', () => {
  const slap = [{ type: 'slapped', by: 'ann', of: 'dan', picked: 2 } as unknown as SessionEvent];
  const ev = roundEnd(['ann', 'ben', 'dan'], slap);
  assert.deepEqual(phoneHears(ev, 'dan'), ['lastPlace']);
  assert.deepEqual(phoneHears(ev, 'ben'), ['gotAway']);
});

test('a forfeit ending: the forfeiting player (last place) hears the trombone, the other the fanfare', () => {
  const ev = roundEnd(['ann', 'ben']);
  assert.deepEqual(phoneHears(ev, 'ben'), ['lastPlace']);
  assert.deepEqual(phoneHears(ev, 'ann'), ['roundWinner']);
});

test('no seat known (no me): the old rule still plays for everyone', () => {
  const ev = roundEnd(['ann', 'ben']);
  assert.deepEqual(phoneHears(ev, undefined), ['roundWinner', 'lastPlace']);
});

test('a player who went out before the round end is still heard by everyone (not a round-end batch)', () => {
  const ev: SessionEvent[] = [{ type: 'playerOut', player: 'ann', place: 1 } as unknown as SessionEvent];
  assert.deepEqual(phoneHears(ev, 'ben'), ['roundWinner']);
});

/** 9bj.F (3.11.0): a slap in a batch, with the card plays that made the trick. */
function slapBatch(slapper: string, slapped: string): SessionEvent[] {
  return [
    { type: 'cardPlayed', player: slapper, card: { id: 'kh' } } as unknown as SessionEvent,
    { type: 'slapped', slapper, slapped, cardsPickedUp: 3 } as unknown as SessionEvent,
  ];
}
const names = (id: string): string => (id === 'ryu' ? 'Ryu' : id === 'sam' ? 'Sam' : id);

test('a slap by Ryu logs the slap once (plus the pick-up), egg on', () => {
  sfxLog.length = 0;
  eventSounds(slapBatch('ryu', 'sam'), true, undefined, { nameOf: names, round: 2 });
  assert.equal(sfxLog.filter((n) => n === 'slap').length, 1);
});

test('a slap by Sam of Ryu (Ryu slapped) logs the slap once and no egg is picked', () => {
  sfxLog.length = 0;
  eventSounds(slapBatch('sam', 'ryu'), true, undefined, { nameOf: names, round: 2 });
  assert.equal(sfxLog.filter((n) => n === 'slap').length, 1);
});

test('without the egg context a slap still logs the slap once (no change for old callers)', () => {
  sfxLog.length = 0;
  eventSounds(slapBatch('ryu', 'sam'), true);
  assert.equal(sfxLog.filter((n) => n === 'slap').length, 1);
});

/** 9bk.E (3.12.0): Perfect and You Lose. Reads the sound queue (sfxLog) and the clip log (sfxClipLog). */
function eggHears(events: SessionEvent[], me: string | undefined, withEgg = true): { names: Sfx[]; clips: string[] } {
  sfxLog.length = 0;
  sfxClipLog.length = 0;
  eventSounds(events, false, me, withEgg ? { nameOf: names, round: 3 } : undefined);
  return { names: [...sfxLog], clips: [...sfxClipLog] };
}

test('9bk: Ryu goes out 1st mid-round: the round-winner sound is Perfect', () => {
  const ev = [{ type: 'playerOut', player: 'ryu', place: 1 } as unknown as SessionEvent];
  assert.deepEqual(eggHears(ev, 'sam'), { names: ['roundWinner'], clips: ['sf-perfect'] });
});

test('9bk: a 1st place by a normal name plays no Perfect', () => {
  const ev = [{ type: 'playerOut', player: 'ann', place: 1 } as unknown as SessionEvent];
  assert.deepEqual(eggHears(ev, 'sam'), { names: ['roundWinner'], clips: [] });
});

test('9bk: 4 players, Ryu is second to last: every phone hears only You Lose', () => {
  const ev = roundEnd(['ann', 'ben', 'ryu', 'dan']);
  for (const me of ['ann', 'ben', 'ryu', 'dan']) {
    assert.deepEqual(eggHears(ev, me), { names: ['lastPlace'], clips: ['sf-you-lose'] }, `phone ${me}`);
  }
});

test('9bk: 2 players, Ryu wins: every phone hears Perfect then You Lose', () => {
  const ev = roundEnd(['ryu', 'sam']);
  for (const me of ['ryu', 'sam']) {
    assert.deepEqual(eggHears(ev, me), { names: ['roundWinner', 'lastPlace'], clips: ['sf-perfect', 'sf-you-lose'] }, `phone ${me}`);
  }
});

test('9bk: Ryu comes last: no egg, the trombone as usual', () => {
  const ev = roundEnd(['sam', 'ryu']);
  assert.deepEqual(eggHears(ev, 'ryu'), { names: ['lastPlace'], clips: [] });
  assert.deepEqual(eggHears(ev, 'sam'), { names: ['roundWinner'], clips: [] });
});

test('9bk: no egg context passed: the same round end as before, no clips', () => {
  const ev = roundEnd(['ryu', 'sam']);
  assert.deepEqual(eggHears(ev, 'ryu', false), { names: ['roundWinner'], clips: [] });
  assert.deepEqual(eggHears(ev, undefined, false), { names: ['roundWinner', 'lastPlace'], clips: [] });
});
