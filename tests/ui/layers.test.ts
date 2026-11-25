// 3.3.2 (CODE.md 9ay.A): pop-ups drawn again at the next redraw get the `seen` class (no entrance replay),
// and every in-game pop-up is wired through layer() and the pop-up stack.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { beginLayers, endLayers, layer, layerWasShown, resetLayers } from '../../src/ui/layers.ts';

// A stand-in for an HTMLElement: layers.ts only touches dataset and classList.
function fakeNode(): HTMLElement {
  const classes = new Set<string>();
  return {
    dataset: {} as Record<string, string>,
    classList: { add: (c: string) => classes.add(c), has: (c: string) => classes.has(c) },
  } as unknown as HTMLElement;
}
const hasSeen = (n: HTMLElement): boolean => (n.classList as unknown as { has: (c: string) => boolean }).has('seen');

function paint(keys: string[]): Map<string, HTMLElement> {
  beginLayers();
  const out = new Map<string, HTMLElement>();
  for (const k of keys) out.set(k, layer(k, fakeNode())!);
  endLayers();
  return out;
}

test('a pop-up drawn at the last paint is marked seen; a new one is not', () => {
  resetLayers();
  const first = paint(['take-controls']);
  assert.equal(hasSeen(first.get('take-controls')!), false, 'first time on screen: it may animate in');
  const second = paint(['take-controls']);
  assert.equal(hasSeen(second.get('take-controls')!), true, 'still on screen: no entrance again');
  assert.equal(second.get('take-controls')!.dataset['layer'], 'take-controls');
});

test('a pop-up missing from one paint comes back as new', () => {
  resetLayers();
  paint(['stats-sheet']);
  paint([]);
  const back = paint(['stats-sheet']);
  assert.equal(hasSeen(back.get('stats-sheet')!), false, 'dropped for a paint: it animates in again');
});

test('null stays null and is never marked', () => {
  resetLayers();
  beginLayers();
  assert.equal(layer('watch-pill', null), null);
  endLayers();
  assert.equal(layerWasShown('watch-pill'), false);
});

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const src = (f: string): string => readFileSync(`${ROOT}src/ui/${f}`, 'utf8');

test('every in-game pop-up goes through layer() and is drawn from popupStack or gameScreen', () => {
  const game = src('game.ts');
  const app = src('app.ts');
  for (const key of ['take-status', 'take-prompts', 'take-controls', 'watch-sheet', 'stats-sheet', 'watch-ask', 'watch-pill', 'remove', 'pick-up']) {
    assert.ok(game.includes(`layer('${key}'`), `game.ts: layer('${key}') is missing`);
  }
  for (const key of ['round-note', 'think', 'menu', 'last', 'target', 'seat-card', 'voice', 'pause', 'pause-ask', 'pause-requests']) {
    assert.ok(game.includes(`layer('${key}'`), `game.ts gameScreen: layer('${key}') is missing`);
  }
  for (const key of ['popup', 'pause-layer', 'rules', 'sound', 'csv', 'exit']) {
    assert.ok(app.includes(`layer('${key}'`), `app.ts: layer('${key}') is missing`);
  }
  assert.ok(game.includes('popupStack(g)'), 'gameScreen draws the pop-up stack');
  assert.ok(app.includes('beginLayers();') && app.includes('endLayers();'), 'paint() brackets the layer pass');
});
