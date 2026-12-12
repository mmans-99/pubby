/**
 * 9bp.B (4.2.0): a computer's chip in the network lobby. A new computer starts on Random style; Hard is a seat with
 * no style; a lobby sent to the other phones keeps the chip.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addBot, newLobby, readToJoiner, setBotChip, type Lobby } from '../../src/net/lobby.ts';

function withBot(): Lobby {
  return addBot(newLobby('Ali'), 'b1', 'Robin', 'hard');
}

test('9bp.B: a new computer starts on Random style', () => {
  const seat = withBot().seats.find((s) => s.id === 'b1');
  assert.deepEqual(seat?.bot, { level: 'hard', play: 'random' });
});

test('9bp.B: Hard is a seat with no style, and a style chip sets play', () => {
  const hard = setBotChip(withBot(), 'b1', 'hard');
  assert.deepEqual(hard.seats.find((s) => s.id === 'b1')?.bot, { level: 'hard' });
  const styled = setBotChip(hard, 'b1', 'speedster');
  assert.deepEqual(styled.seats.find((s) => s.id === 'b1')?.bot, { level: 'hard', play: 'speedster' });
});

test('9bp.B: a lobby with a Hard seat and a styled seat survives the joiner parse', () => {
  const l = setBotChip(addBot(withBot(), 'b2', 'Sam', 'hard'), 'b1', 'hard');
  const l2 = setBotChip(l, 'b2', 'folder');
  const parsed = readToJoiner({ t: 'lobby', you: 'x', lobby: { seats: l2.seats, jokers: true, pauseLimit: null, seating: 'host', started: false, adding: false } });
  assert.ok(parsed && parsed.t === 'lobby');
  const bots = parsed.lobby.seats.filter((x) => x.bot);
  assert.deepEqual(bots.map((x) => x.bot), [{ level: 'hard' }, { level: 'hard', play: 'folder' }]);
});
