/** AI-tuning recordings (CODE.md 9au.5, 3.2.3). Pure: no browser needed. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSession } from '../../src/session/session.ts';
import { playBotGame } from '../ai/botgame.ts';
import {
  finishRecording, peopleCount, recordStep, scrub, shareParts, startRecording, type Recording,
} from '../../src/session/recording.ts';
import { seededRng } from '../../src/rules/rng.ts';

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
    assert.ok(['dealt', 'swapped', 'reshuffled', 'trickStart', 'taken', 'pickedUp'].includes(snap.reason));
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

test('a real 8-player, 10-round game: size measured (target 100 KB, ceiling 400 KB)', () => {
  const result = playBotGame({ players: 8, levels: ['normal'], rounds: 10, seed: 22, people: { count: 2, style: 'mixed' } });
  assert.equal(result.finished, true);
  const full = result.session;
  const rec = startRecording({ ...full, log: [] }, { view: 'full', mode: 'online', app: '3.2.3', nowMs: NOW });
  assert.ok(rec);
  // One step per log entry, as the phone does it, so snapshots come at the right times. The hands
  // are the final ones, which holds fewer cards than mid-game: a rough (low) size estimate.
  for (let i = 1; i <= full.log.length; i += 1) recordStep(rec, { ...full, log: full.log.slice(0, i) }, NOW + i);
  const json = JSON.stringify(finishRecording(rec, true));
  // 3.2.3 measured 334 KB here (target 100 KB, missed; see DEVLOG). The ceiling only catches a big regression.
  assert.ok(json.length < 400 * 1024, `size ${json.length} bytes, ${full.log.length} log entries, ${rec.hands.length} hand snapshots`);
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
