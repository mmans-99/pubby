/** AI-tuning recordings (CODE.md 9au.5, 3.2.3). Pure: no browser needed. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSession } from '../../src/session/session.ts';
import { playBotGame } from '../ai/botgame.ts';
import {
  finishRecording, peopleCount, recordStep, scrub, shareParts, startRecording, type Recording,
} from '../../src/session/recording.ts';
import { replayRecording } from '../../src/session/recording_replay.ts';
import type { Session } from '../../src/session/types.ts';

/**
 * The 8-player size ceiling (bytes): 190,636 measured in 3.2.4 (seed 22, 10 rounds), plus 10%.
 * Target was 100 KB and is missed: see DEVLOG 3.2.4 and CODE.md 9av.B (Opus decides any format change).
 */
// 3.4.0: re-measured. Normal now plays a different game on this seed (2,154 log entries, 212,270 bytes),
// so the ceiling is that measured figure plus 10%. The format is unchanged (see DEVLOG 3.4.0).
const SIZE_CEILING = 233_500;
import { seededRng } from '../../src/rules/rng.ts';
import { slow } from '../slow.ts';

const NOW = Date.UTC(2026, 10, 22, 10, 0, 0);
const ANN = 'Annabelle Quill';
const BEN = 'Bartholomew Vane';

function setup(people: number, computers: number) {
  const players = [
    ...Array.from({ length: people }, (_, i) => ({ id: `h${i}`, profileName: i === 0 ? ANN : i === 1 ? BEN : `Person${i}`, sessionName: '' })),
    ...Array.from({ length: computers }, (_, i) => ({ id: `c${i}`, profileName: `Computer${i}`, sessionName: '', computer: true })),
  ];
  return createSession({ players, hostId: 'h0', jokerRuleEnabled: true, pauseTimeLimitSec: null, waitForAll: false }, seededRng(7));
}

test('a game with one person and computers is not recorded', () => {
  const { session } = setup(1, 2);
  assert.equal(peopleCount(session.players), 1);
  assert.equal(startRecording(session, { view: 'full', mode: 'local', app: '3.2.3', nowMs: NOW }), null);
});

test('two people with a computer seat is recorded, computers labelled', () => {
  const { session } = setup(2, 1);
  const rec = startRecording(session, { view: 'full', mode: 'online', app: '3.2.3', nowMs: NOW, me: 'h0', levels: { c0: 'hard' } });
  assert.ok(rec);
  assert.deepEqual(rec.seats.map((s) => s.kind), session.order.map((id) => (id.startsWith('c') ? 'computer' : 'person')));
  const me = rec.seats.find((s) => s.me);
  assert.equal(me?.seat, `P${session.order.indexOf('h0') + 1}`);
  assert.equal(rec.seats.find((s) => s.kind === 'computer')?.level, 'hard');
});

test('no player id or name appears anywhere in the finished recording', () => {
  const { session } = setup(2, 2);
  const rec = startRecording(session, { view: 'full', mode: 'local', app: '3.2.3', nowMs: NOW });
  assert.ok(rec);
  const done = recordStep(rec, session, NOW + 5000);
  const text = JSON.stringify(finishRecording(done, true));
  for (const s of ['h0', 'h1', 'c0', 'c1', ANN, BEN, 'Person2', 'Computer0', 'Computer1']) {
    assert.equal(text.includes(`"${s}"`), false, `found ${s}`);
    assert.equal(text.includes(s), false, `found substring ${s}`);
  }
  assert.ok(text.includes('"P1"'));
});

test('message text is dropped, the message type is kept', () => {
  const out = JSON.stringify(scrub({ type: 'chatMessage', text: 'secret words', player: 'h0' }, new Map([['h0', 'P1']])));
  assert.equal(out.includes('secret words'), false);
  assert.ok(out.includes('[message]'));
  assert.ok(out.includes('"P1"'));
});

test('a partial (seat) recording has no hands snapshots', () => {
  const { session } = setup(2, 0);
  const rec = startRecording(session, { view: 'seat', mode: 'nearby', app: '3.2.3', nowMs: NOW, me: 'h1' });
  assert.ok(rec);
  const done = finishRecording(recordStep(rec, session, NOW + 1), false);
  assert.equal(done.view, 'seat');
  assert.equal(done.ended, false);
  assert.deepEqual(done.hands, []);
});

test('a full recording snapshots the hands when the deal changes', () => {
  const { session } = setup(2, 1);
  const rec = startRecording(session, { view: 'full', mode: 'local', app: '3.2.3', nowMs: NOW });
  assert.ok(rec);
  const done = finishRecording(recordStep(rec, session, NOW + 1), true);
  assert.ok(done.log.length > 0);
  for (const snap of done.hands) {
    assert.ok(['dealt', 'swapped', 'reshuffled', 'taken', 'pickedUp', 'roundEnd'].includes(snap.reason));
    assert.equal(typeof snap.logAt, 'number');
    assert.ok(Object.keys(snap.hands).every((k) => /^P\d+$/.test(k)));
  }
});

test('a log that grows is taken once, with each entry kept in order', () => {
  const { session } = setup(2, 0);
  const rec = startRecording(session, { view: 'full', mode: 'local', app: '3.2.3', nowMs: NOW });
  assert.ok(rec);
  const first = recordStep(rec, session, NOW + 1);
  const n = first.log.length;
  recordStep(first, session, NOW + 2);
  assert.equal(first.log.length, n);
  assert.equal(first.seen, session.log.length);
});

test('cards are written as their id, and a false ultimate flag is left out (9av.B)', () => {
  const { session } = setup(2, 1);
  const rec = startRecording(session, { view: 'full', mode: 'local', app: '3.2.4', nowMs: NOW });
  assert.ok(rec);
  const done = finishRecording(recordStep(rec, session, NOW + 1), true);
  const text = JSON.stringify(done);
  assert.equal(text.includes('"kind":"standard"'), false, 'a card is still an object');
  assert.equal(text.includes('"ultimate":false'), false, 'ultimate false is written');
  assert.equal(scrub({ kind: 'joker', id: 'joker-0' }, new Map()), 'joker-0');
  assert.deepEqual(scrub({ kind: 'standard', id: 'clubs-10', suit: 'clubs', rank: 10 }, new Map()), 'clubs-10');
});

/** One recording of a bot game, stepped the way a phone steps it (one batch per action). */
function recordBotGame(players: number, rounds: number, seed: number, people: number) {
  const steps: Session[] = [];
  const result = playBotGame({ players, levels: ['normal'], rounds, seed, people: { count: people, style: 'mixed' }, onStep: (s) => steps.push(s) });
  assert.equal(result.finished, true);
  const rec = startRecording({ ...result.session, log: [] }, { view: 'full', mode: 'online', app: '3.2.4', nowMs: NOW });
  assert.ok(rec);
  steps.forEach((st, i) => recordStep(rec, st, NOW + i + 1));
  return { recording: finishRecording(rec, true), session: result.session };
}

test('the replay of a real bot game matches every snapshot (9av.B)', () => {
  const { recording } = recordBotGame(4, 3, 5, 2);
  const report = replayRecording(recording);
  assert.equal(report.problem, undefined);
  assert.equal(report.ok, true);
  assert.ok(report.replayed > 0, 'nothing was replayed');
  assert.ok(report.tricks > 0, 'no trick was replayed');
});

test('the replay catches a hand that does not match the log (9av.B)', () => {
  const { recording } = recordBotGame(4, 3, 5, 2);
  const broken: Recording = JSON.parse(JSON.stringify(recording));
  const target = broken.hands.find((h) => h.reason === 'roundEnd' || h.reason === 'taken' || h.reason === 'pickedUp');
  assert.ok(target, 'no snapshot to break');
  const label = Object.keys(target.hands).find((k) => (target.hands[k] ?? []).length > 0);
  assert.ok(label);
  target.hands[label] = (target.hands[label] ?? []).slice(1);
  const report = replayRecording(broken);
  assert.equal(report.ok, false);
  assert.ok(report.problem?.includes('snapshot says'), report.problem ?? '');
});

test('a real 8-player, 10-round game: size and replay (target 100 KB, ceiling measured + 10%)', slow, () => {
  const { recording, session } = recordBotGame(8, 10, 22, 2);
  assert.equal(session.rounds.length >= 10, true);
  const json = JSON.stringify(recording);
  const report = replayRecording(recording);
  assert.equal(report.ok, true, report.problem ?? '');
  // 9av.B measured here: see DEVLOG for the number. The ceiling only catches a big regression.
  assert.ok(json.length < SIZE_CEILING, `size ${json.length} bytes, ${session.log.length} log entries, ${recording.hands.length} hand snapshots`);
});

test('shared files are split under the part limit and no game is lost', () => {
  const game = (i: number): Recording => ({ format: 1, app: '3.2.3', view: 'full', ended: true, mode: 'local', recordedAt: '2026-11-22', seats: [], rules: { jokerRuleEnabled: true, jokerTotal: 2, target: null, dealMode: 'auto' }, log: [{ at: 0, entry: 'x'.repeat(60_000) + i }], hands: [] });
  const games = Array.from({ length: 6 }, (_, i) => game(i));
  const parts = shareParts(games, 200_000);
  assert.ok(parts.length > 1);
  let count = 0;
  for (const p of parts) {
    assert.ok(p.length <= 200_000);
    const parsed = JSON.parse(p) as { format: number; games: Recording[] };
    assert.equal(parsed.format, 1);
    count += parsed.games.length;
  }
  assert.equal(count, 6);
});
