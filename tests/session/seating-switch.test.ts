// CODE.md 9bd.A (3.8.0): the two random-seats switches. Pure rules (no DOM).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { effectiveSeating, readSeating, seatingFromSwitch, seatingLine, seatingNote } from '../../src/session/seating.ts';

test('turning one switch on turns the other off', () => {
  assert.equal(seatingFromSwitch('host', 'game', true), 'game');
  assert.equal(seatingFromSwitch('game', 'round', true), 'round');
  assert.equal(seatingFromSwitch('round', 'game', true), 'game');
});

test('turning a switch off gives the host order, but only if that switch was the one on', () => {
  assert.equal(seatingFromSwitch('game', 'game', false), 'host');
  assert.equal(seatingFromSwitch('round', 'game', false), 'round');
  assert.equal(seatingFromSwitch('host', 'round', false), 'host');
});

test('unknown or missing values (saves from before 3.8.0) are the host order', () => {
  assert.equal(readSeating(undefined), 'host');
  assert.equal(readSeating('shuffle'), 'host');
  assert.equal(readSeating('round'), 'round');
});

test('2 players never draw seats: the mode is the host order', () => {
  assert.equal(effectiveSeating('game', 2), 'host');
  assert.equal(effectiveSeating('round', 2), 'host');
  assert.equal(effectiveSeating('round', 3), 'round');
});

test('the lines shown in place of the arrows and in the settings summary', () => {
  assert.equal(seatingNote('game'), 'Seats are drawn when the game starts');
  assert.equal(seatingNote('round'), 'Seats are drawn again every round');
  assert.equal(seatingNote('host'), null);
  assert.equal(seatingLine('round'), 'Random seats each round');
  assert.equal(seatingLine(undefined), 'Seats as set by the host');
});
