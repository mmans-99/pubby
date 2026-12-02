// CODE.md 9bd.D (3.8.0): random seats per game or every round. The seats are drawn with the session rng,
// the new seating is always a different table, 2 players never draw, and 'host' changes nothing.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seededRng } from '../../src/rules/rng.ts';
import { applyAction, createSession, sameTable } from '../../src/session/session.ts';
import type { PlayerId, Session, SeatingMode, SessionSetup } from '../../src/session/types.ts';
import { act, dealAll, pickDealer, playRound, setupFor, startedRound } from './helpers.ts';
import { playBotGame } from '../ai/botgame.ts';
import { slow } from '../slow.ts';
import { finishRecording, recordStep, startRecording } from '../../src/session/recording.ts';
import { replayRecording } from '../../src/session/recording_replay.ts';

function start(n: number, seating: SeatingMode | undefined, seed: number): Session {
  const setup: SessionSetup = { ...setupFor(n), ...(seating === undefined ? {} : { seating }) };
  return createSession(setup, seededRng(seed)).session;
}

/** Every seats-drawn event in the log, in order, as the clockwise order it gave. */
function drawn(s: Session): PlayerId[][] {
  return s.log.flatMap((e) => (e.event.type === 'seatsShuffled' ? [[...e.event.order]] : []));
}

/** Plays one round to its results and moves to the next round (the winner picks the dealer). */
function nextRound(s: Session, seed: number): Session {
  const rng = seededRng(seed);
  let t = dealAll(s, rng);
  t = startedRound(t, rng, 'p1');
  t = playRound(t, rng);
  return act(t, { type: 'advance', by: t.hostId }, rng);
}

test('sameTable: a rotation is the same table, a reversed circle is not (3 or more players)', () => {
  assert.equal(sameTable(['p1', 'p2', 'p3', 'p4'], ['p3', 'p4', 'p1', 'p2']), true);
  assert.equal(sameTable(['p1', 'p2', 'p3'], ['p1', 'p3', 'p2']), false);
  assert.equal(sameTable(['p1', 'p2', 'p3', 'p4'], ['p1', 'p2', 'p4', 'p3']), false);
});

test("'host' (the default): no seats are drawn, the host's order is kept", () => {
  const s = start(4, undefined, 1);
  assert.equal(s.seating ?? 'host', 'host');
  assert.deepEqual(s.order, ['p1', 'p2', 'p3', 'p4']);
  assert.deepEqual(drawn(s), []);
});

test("'game': one draw at the start, before round 1 is dealt, and the same seats all game", () => {
  let s = start(4, 'game', 2);
  const shuffles = drawn(s);
  assert.equal(shuffles.length, 1);
  assert.notEqual(sameTable(shuffles[0]!, ['p1', 'p2', 'p3', 'p4']), true);
  assert.deepEqual([...s.order], shuffles[0]);
  // The event comes before the first round starts.
  const types = s.log.map((e) => e.event.type);
  assert.ok(types.indexOf('seatsShuffled') < types.indexOf('roundStarted'));
  // The players list keeps the lobby order; only the seats change.
  assert.deepEqual(s.players.map((p) => p.id), ['p1', 'p2', 'p3', 'p4']);
  s = nextRound(pickDealer(s, seededRng(3)), 4);
  assert.equal(s.round, 2);
  assert.equal(drawn(s).length, 1, "no second draw in 'game' mode");
});

test("'round': seats are drawn for round 1 at the start, then again at the start of every round", () => {
  let s = start(4, 'round', 5);
  assert.equal(drawn(s).length, 1, 'round 1 is drawn at the start (9bd.B.2)');
  assert.notEqual(sameTable(drawn(s)[0]!, ['p1', 'p2', 'p3', 'p4']), true);
  s = nextRound(s, 6);
  assert.equal(s.round, 2);
  const after2 = drawn(s);
  assert.equal(after2.length, 2, 'round 2 draws once more');
  assert.equal(sameTable(after2[1]!, after2[0]!), false, 'round 2 is a different table from round 1');
  s = nextRound(s, 7);
  const all = drawn(s);
  assert.equal(all.length, 3, 'round 3 draws again');
  assert.equal(sameTable(all[2]!, all[1]!), false, 'round 3 is a different table from round 2');
});

test("'round' draws before the winner picks the dealer", () => {
  let s = start(3, 'round', 9);
  s = nextRound(s, 10);
  assert.equal(s.phase, 'chooseDealer');
  assert.equal(drawn(s).length, 2);
  assert.deepEqual([...s.order], drawn(s)[1]);
  // The draw is the last thing logged: the winner's dealer choice comes after it.
  assert.equal(s.log[s.log.length - 1]!.event.type, 'seatsShuffled');
});

test("'round' with 3 players: different table every time over many seeds", () => {
  for (let seed = 1; seed <= 30; seed++) {
    const s = start(3, 'round', seed);
    const t = nextRound(s, seed + 100);
    const last = drawn(t);
    assert.equal(last.length, 2);
    assert.equal(sameTable(last[1]!, last[0]!), false, `seed ${seed}`);
  }
});

test('2 players: no seats are drawn in any mode (every seating is the same table)', () => {
  for (const mode of ['game', 'round'] as const) {
    const s = start(2, mode, 11);
    assert.deepEqual(drawn(s), []);
    assert.deepEqual([...s.order], ['p1', 'p2']);
    assert.deepEqual(drawn(nextRound(s, 12)), [], `${mode}: round 2`);
  }
});

test('a save from before 3.8.0 (no seating field) plays as host', () => {
  const s = start(4, undefined, 13);
  const old = { ...s, seating: undefined };
  assert.deepEqual(drawn(nextRound(old, 14)), []);
});

test("3 whole games with random seats every round (one each at 3, 5 and 8 players): fast smoke (9bh.A)", () => {
  let finished = 0;
  for (let seed = 1; seed <= 3; seed++) {
    const n = [3, 5, 8][seed % 3]!;
    const r = playBotGame({ players: n, levels: ['normal', 'hard', 'easy'], rounds: 2, seed: 700 + seed, seating: 'round' });
    assert.equal(r.refused, 0, `seed ${seed}, ${n} players: refused moves`);
    assert.equal(r.crashed, 0, `seed ${seed}, ${n} players: crashed decisions`);
    if (r.finished) finished += 1;
  }
  assert.equal(finished, 3, 'every game finished');
});

test("30 whole games with random seats every round (3, 5 and 8 players): no refused or crashed moves (9bh.B.1, slow set)", slow, () => {
  let finished = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const n = [3, 5, 8][seed % 3]!;
    const r = playBotGame({ players: n, levels: ['normal', 'hard', 'easy'], rounds: 2, seed: 700 + seed, seating: 'round' });
    assert.equal(r.refused, 0, `seed ${seed}, ${n} players: refused moves`);
    assert.equal(r.crashed, 0, `seed ${seed}, ${n} players: crashed decisions`);
    if (r.finished) finished += 1;
  }
  assert.equal(finished, 30, 'every game finished');
});

test("random seats per game, whole games at 3, 5 and 8 players: no refused or crashed moves", () => {
  for (const n of [3, 5, 8]) {
    const r = playBotGame({ players: n, levels: ['normal', 'hard', 'easy'], rounds: 3, seed: 900 + n, seating: 'game' });
    assert.equal(r.refused, 0, `game, ${n} players: refused moves`);
    assert.equal(r.crashed, 0, `game, ${n} players: crashed decisions`);
    assert.ok(r.finished, `game, ${n} players: game did not finish`);
  }
});

test("a recording of a 'round' game replays cleanly (9bd.B.6: the draw moves no cards)", () => {
  const steps: Session[] = [];
  const result = playBotGame({ players: 4, levels: ['normal'], rounds: 3, seed: 41, people: { count: 2, style: 'mixed' }, seating: 'round', onStep: (st) => steps.push(st) });
  assert.equal(result.finished, true);
  assert.ok(result.session.log.some((e) => e.event.type === 'seatsShuffled'));
  const rec = startRecording({ ...result.session, log: [] }, { view: 'full', mode: 'online', app: '3.8.0', nowMs: Date.UTC(2026, 10, 29) });
  assert.ok(rec);
  steps.forEach((st, i) => recordStep(rec, st, Date.UTC(2026, 10, 29) + i + 1));
  const report = replayRecording(finishRecording(rec, true));
  assert.equal(report.problem, undefined);
  assert.equal(report.ok, true);
});
