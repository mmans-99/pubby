// 9br.C.1, C.9 (4.3.0): which music set goes with the table style or the Settings choice, and the loop table.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chosenSet, normalizeMusicChoice, setForTheme, setMusicChoice, musicChoice } from '../../src/audio/musicset.ts';
import { MUSIC_LOOPS, MUSIC_PATHS } from '../../src/audio/musicfiles.ts';
import type { Theme } from '../../src/ui/theme.ts';

const g = globalThis as unknown as { localStorage?: unknown };

test('the default choice is match (the set follows the table style)', () => {
  assert.equal(normalizeMusicChoice(undefined), 'match');
  assert.equal(normalizeMusicChoice(null), 'match');
  assert.equal(normalizeMusicChoice('jazz'), 'match');
  assert.equal(normalizeMusicChoice('ROCK'), 'match');
  assert.equal(normalizeMusicChoice('rock'), 'rock');
  assert.equal(normalizeMusicChoice('fireside'), 'fireside');
  assert.equal(normalizeMusicChoice('80s'), '80s');
});

test('each table style brings its own set', () => {
  const expected: Record<Theme, string> = {
    classic: 'fireside', deco: 'fireside', pub: 'rock', modern: 'synth', neon: '80s', warehouse: 'techno',
  };
  for (const [t, set] of Object.entries(expected)) assert.equal(setForTheme(t as Theme), set, t);
});

test('chosenSet: match follows the table style, a picked set wins', () => {
  assert.equal(chosenSet('warehouse', 'match'), 'techno');
  assert.equal(chosenSet('classic', 'match'), 'fireside');
  assert.equal(chosenSet('warehouse', 'fireside'), 'fireside');
  assert.equal(chosenSet('classic', 'synth'), 'synth');
  assert.equal(chosenSet('neon', 'techno'), 'techno');
});

test('the choice is saved under pubby.music.v1 and survives a missing storage', () => {
  const store = new Map<string, string>();
  g.localStorage = {
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    setItem: (k: string, v: string) => { store.set(k, String(v)); },
  };
  setMusicChoice('80s');
  assert.equal(store.get('pubby.music.v1'), '80s');
  assert.equal(musicChoice(), '80s');
  setMusicChoice('match');
  assert.equal(store.get('pubby.music.v1'), 'match');
  g.localStorage = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('full'); } };
  assert.doesNotThrow(() => setMusicChoice('rock'));
  assert.equal(musicChoice(), 'rock');
  setMusicChoice('match');
  g.localStorage = undefined;
});

test('the loop table covers all 20 files, with loops inside the trimmed file', () => {
  assert.equal(MUSIC_PATHS.length, 20);
  for (const [set, parts] of Object.entries(MUSIC_LOOPS)) {
    for (const [part, info] of Object.entries(parts)) {
      assert.ok(info.loopStart >= 0, `${set} ${part} start`);
      assert.ok(info.loopEnd > info.loopStart + 10, `${set} ${part} loop is long enough`);
      assert.ok(Number.isFinite(info.gainDb), `${set} ${part} gain`);
    }
  }
});
