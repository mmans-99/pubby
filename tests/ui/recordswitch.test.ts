/**
 * 9bp.A (4.2.0): the recording switch is on by default. Only a phone where someone switched it off ('0') stays off.
 * localStorage is stubbed (Node has none).
 */
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { recordingSwitchOn, setRecordingSwitch, showRecordingOffLine } from '../../src/ui/recordstore.ts';

const g = globalThis as unknown as { localStorage?: Storage };
const hadStorage = 'localStorage' in g;
const saved = g.localStorage;
let store: Map<string, string>;

beforeEach(() => {
  store = new Map();
  g.localStorage = {
    getItem: (k: string) => (store.has(k) ? (store.get(k) as string) : null),
    setItem: (k: string, v: string) => { store.set(k, String(v)); },
    removeItem: (k: string) => { store.delete(k); },
    clear: () => store.clear(),
    key: () => null,
    get length() { return store.size; },
  } as unknown as Storage;
});

afterEach(() => {
  if (hadStorage) g.localStorage = saved;
  else delete g.localStorage;
});

test('9bp.A: nothing stored means recording is on', () => {
  assert.equal(recordingSwitchOn(), true);
});

test('9bp.A: a stored 1 means on', () => {
  setRecordingSwitch(true);
  assert.equal(recordingSwitchOn(), true);
});

test('9bp.A: a stored 0 means off, and switching back on works', () => {
  setRecordingSwitch(false);
  assert.equal(recordingSwitchOn(), false);
  setRecordingSwitch(true);
  assert.equal(recordingSwitchOn(), true);
});

// 9bo.B (4.2.0): the "Recording is off" line.
test('9bo.B: shows only for the host, two or more people, with the switch off', () => {
  assert.equal(showRecordingOffLine(2, true, false), true);
  assert.equal(showRecordingOffLine(5, true, false), true);
});

test('9bo.B: hidden with one person, with the switch on, or on a guest phone', () => {
  assert.equal(showRecordingOffLine(1, true, false), false);
  assert.equal(showRecordingOffLine(0, true, false), false);
  assert.equal(showRecordingOffLine(2, true, true), false);
  assert.equal(showRecordingOffLine(3, false, false), false);
});
