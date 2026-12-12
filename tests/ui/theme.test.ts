// 9bl.E.1 (4.0.0), 9bl.H.4: the table style. The default is Classic; unknown values fall back to it; the choice is
// kept under its own key; storage errors never throw.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeTheme, setTheme, theme } from '../../src/ui/theme.ts';

type Store = Map<string, string>;
const g = globalThis as unknown as { localStorage?: unknown };

function fakeStorage(): Store {
  const m: Store = new Map();
  g.localStorage = {
    getItem: (k: string) => (m.has(k) ? m.get(k)! : null),
    setItem: (k: string, v: string) => { m.set(k, String(v)); },
    removeItem: (k: string) => { m.delete(k); },
  };
  return m;
}

test('the default is Classic', () => {
  assert.equal(normalizeTheme(undefined), 'classic');
  assert.equal(normalizeTheme(null), 'classic');
  assert.equal(normalizeTheme(''), 'classic');
});

test('unknown or missing values become Classic; the six known ones are kept (9br.E)', () => {
  assert.equal(normalizeTheme('green'), 'classic');
  assert.equal(normalizeTheme('PUB'), 'classic');
  assert.equal(normalizeTheme(42), 'classic');
  assert.equal(normalizeTheme('modern'), 'modern');
  assert.equal(normalizeTheme('deco'), 'deco');
  assert.equal(normalizeTheme('pub'), 'pub');
  assert.equal(normalizeTheme('classic'), 'classic');
  assert.equal(normalizeTheme('neon'), 'neon');
  assert.equal(normalizeTheme('warehouse'), 'warehouse');
  assert.equal(normalizeTheme('WAREHOUSE'), 'classic');
});

test('a chosen style is saved under pubby.theme.v1 and read back by a fresh load', async () => {
  const store = fakeStorage();
  setTheme('deco');
  assert.equal(store.get('pubby.theme.v1'), 'deco');
  const modulePath = '../../src/ui/theme.ts';
  const fresh = (await import(modulePath + '?reload=1')) as { theme(): string };
  assert.equal(fresh.theme(), 'deco');
  setTheme('pub');
  assert.equal(store.get('pubby.theme.v1'), 'pub');
});

test('storage that throws does not stop the choice (it lasts for the visit)', () => {
  g.localStorage = {
    getItem: () => { throw new Error('blocked'); },
    setItem: () => { throw new Error('full'); },
  };
  assert.doesNotThrow(() => setTheme('modern'));
  assert.equal(theme(), 'modern');
  setTheme('pub');
  g.localStorage = undefined;
});
