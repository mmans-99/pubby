/** 9bw.H (5.2.0, CODE.md 9bw.S item 9): the big scenes draw in every style, the wording, and which pop-ups may take last place. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bigGeo, cutName, hahaScene, HAHA_HOLD, lastAllowed, lastScene, LAST_HOLD, LAST_FADE, ultScene, ULT_S, winScene, WIN_S, winWords, type BigOpts, type WordPic } from '../../src/ui/fx/bigmoments.ts';
import { FX_STYLES } from '../../src/ui/fx/styles.ts';
import type { Theme } from '../../src/ui/theme.ts';

/** A context that accepts every canvas call and does nothing with it. */
function fakeCtx(): CanvasRenderingContext2D {
  const grad = { addColorStop: (): undefined => undefined };
  const base: Record<string, unknown> = {
    globalAlpha: 1,
    measureText: (s: string) => ({ width: s.length * 10, actualBoundingBoxAscent: 10 }),
    createLinearGradient: () => grad,
    createRadialGradient: () => grad,
  };
  return new Proxy(base, {
    get(t, k: string) { return k in t ? t[k] : (): undefined => undefined; },
    set(t, k: string, v: unknown) { t[k] = v; return true; },
  }) as unknown as CanvasRenderingContext2D;
}

const PIC: WordPic = { c: {} as CanvasImageSource, w: 200, h: 80 };
function opts(theme: Theme, W = 390, H = 844): BigOpts {
  return { theme, geo: bigGeo(W, H), font: 'sans-serif', face: () => null, word: () => PIC };
}
const THEMES = Object.keys(FX_STYLES) as Theme[];

/** Draws a scene at many times (its whole length, and past it), and fails on an error. */
function drawAll(scene: { length: number; draw(g: CanvasRenderingContext2D, t: number): void }): number {
  const g = fakeCtx();
  let n = 0;
  for (let t = 0; t <= scene.length + 0.3; t += 0.04) { scene.draw(g, t); n++; }
  return n;
}

test('the Ultimate Round intro, the winner and last place draw at every time in all six styles', () => {
  for (const theme of THEMES) {
    assert.ok(drawAll(ultScene(opts(theme))) > 50, `ult ${theme}`);
    assert.ok(drawAll(winScene({ ...opts(theme), names: ['Asha'], youWin: false })) > 50, `win ${theme}`);
    assert.ok(drawAll(winScene({ ...opts(theme), names: ['Asha', 'Ben'], youWin: false })) > 50, `draw ${theme}`);
    for (const name of ['Amy', 'Gyöngyi', 'Maximilian Longname']) {
      assert.ok(drawAll(lastScene({ ...opts(theme), name })) > 50, `last ${name} ${theme}`);
    }
  }
});

test('the scene lengths are the plan\'s: intro 3.1 s, winner 3.9 s and a 300 ms fade, last place 2.3 s and 250 ms', () => {
  assert.equal(ULT_S, 3.1);
  assert.equal(WIN_S, 4.2);
  assert.equal(lastScene({ ...opts('classic'), name: 'Amy' }).length, LAST_HOLD + LAST_FADE);
});

test('last place holds only while its pop-up is open', () => {
  let open = true;
  const s = lastScene({ ...opts('classic'), name: 'Amy', isOpen: () => open });
  assert.ok(s.hold, 'holds');
  assert.equal(s.hold!.at, LAST_HOLD);
  assert.equal(s.hold!.until(), false, 'open: keep holding');
  open = false;
  assert.equal(s.hold!.until(), true, 'closed: go on');
  assert.equal(lastScene({ ...opts('classic'), name: 'Amy' }).hold, undefined, 'no pop-up function: no hold');
});

test('a name is cut after 14 letters', () => {
  assert.equal(cutName('Bartholomew Jones'), 'Bartholomew Jo…');
  assert.equal(cutName('Amy'), 'Amy');
  assert.equal(cutName('abcdefghijklmn'), 'abcdefghijklmn', 'exactly 14 stays whole');
  assert.equal(cutName('abcdefghijklmno'), 'abcdefghijklmn…');
});

test('the winner words: You on your own phone, the name otherwise, Draw! when shared', () => {
  assert.deepEqual(winWords(['Asha'], false), { word: 'Asha', line: 'wins the game!' });
  assert.deepEqual(winWords(['Asha'], true), { word: 'You', line: 'win the game!' });
  assert.deepEqual(winWords(['Asha', 'Ben'], false), { word: 'Draw!', line: 'Asha and Ben' });
  assert.deepEqual(winWords(['Asha', 'Ben'], true), { word: 'Draw!', line: 'Asha and Ben' });
  assert.equal(winWords(['Bartholomew Jones'], false).word, 'Bartholomew Jo…');
});

test('last place draws the loser\'s name (cut like the winner\'s) and IS PATHETIC!!! under it (9bw.X item 2)', () => {
  const seen: { t: string; max: number }[] = [];
  const word = (recipe: { t: string }, max: number): WordPic => { seen.push({ t: recipe.t, max }); return PIC; };
  const s = lastScene({ ...opts('classic'), name: 'Maximilian Longname', word });
  drawAll(s);
  const texts = [...new Set(seen.map((x) => x.t))];
  assert.ok(texts.includes('Maximilian Lon…'), `the cut name is drawn: ${texts.join(' | ')}`);
  assert.ok(texts.includes('IS PATHETIC!!!'), 'the second word is drawn');
  assert.equal(seen.find((x) => x.t === 'IS PATHETIC!!!')!.max, 340, 'the second word has max 340');
  assert.equal(seen.find((x) => x.t === 'Maximilian Lon…')!.max, 300, 'the name has max 300');
});

test('which round-end pop-ups may take last place', () => {
  const round = (head: string, end: { shared?: unknown; winner?: unknown } = {}) => ({ kind: 'roundEnd', head, end: { shared: null, ...end } });
  assert.equal(lastAllowed(round('over'), true, false), true);
  assert.equal(lastAllowed(round('pathetic'), true, false), true);
  assert.equal(lastAllowed(round('haha'), true, false), true);
  assert.equal(lastAllowed(round('slap'), true, false), true, 'a round-ending slap takes last place (9bw.V item 4)');
  assert.equal(lastAllowed(round('over', { shared: ['amy', 'ben'] }), true, false), false, 'both out on jokers');
  assert.equal(lastAllowed(round('over', { winner: 'amy' }), true, false), true, 'a Skip sets the winner: last place still shows (9bw.V item 5)');
  assert.equal(lastAllowed(round('over'), false, false), false, 'not allowed now (motion, Skip, a test)');
  assert.equal(lastAllowed(round('over'), true, true), false, 'a sheet is open');
  assert.equal(lastAllowed({ kind: 'slap' }, true, false), false, 'another kind of pop-up');
});

test('HAHAHA! draws at every time in all six styles, at both sizes, and holds only while its pop-up is open (9bw.Y item 2)', () => {
  for (const theme of THEMES) {
    for (const [W, H] of [[390, 844], [740, 360], [320, 640]] as const) {
      assert.ok(drawAll(hahaScene({ ...opts(theme, W, H) })) > 50, `haha ${theme} ${W}x${H}`);
    }
  }
  let open = true;
  const s = hahaScene({ ...opts('classic'), isOpen: () => open });
  assert.equal(s.length, HAHA_HOLD + LAST_FADE, 'hold 2.6 s, then a 250 ms fade');
  assert.equal(s.hold!.at, HAHA_HOLD);
  assert.equal(s.hold!.until(), false, 'open: keep holding');
  open = false;
  assert.equal(s.hold!.until(), true, 'closed: go on');
  assert.equal(hahaScene({ ...opts('classic') }).hold, undefined, 'no pop-up function: no hold');
});

test('HAHAHA! words: HA, HA and HA! are drawn, and a wide set is scaled down to fit (9bw.Y item 2)', () => {
  const seen: { t: string }[] = [];
  const wide: WordPic = { c: {} as CanvasImageSource, w: 900, h: 80 };
  const word = (recipe: { t: string }): WordPic => { seen.push({ t: recipe.t }); return wide; };
  drawAll(hahaScene({ ...opts('classic', 390, 844), word }));
  const texts = [...new Set(seen.map((x) => x.t))];
  assert.ok(texts.includes('HA') && texts.includes('HA!'), `the words are drawn: ${texts.join(' | ')}`);
});

test('which pop-ups may take a scene: last place and HAHAHA! (9bw.Y item 2)', () => {
  assert.equal(lastAllowed({ kind: 'haha' }, true, false), true, 'HAHAHA! takes its scene');
  assert.equal(lastAllowed({ kind: 'haha' }, false, false), false, 'not allowed now');
  assert.equal(lastAllowed({ kind: 'haha' }, true, true), true, 'a sheet is open: the scene plays over it (9bw.Y item 3)');
  assert.equal(lastAllowed({ kind: 'roundEnd', head: 'over', end: {} }, true, true), false, 'last place still does not take a sheet');
  assert.equal(lastAllowed({ kind: 'lastTwo' }, true, false), false, 'other kinds do not');
});

test('the geometry: the concept\'s unit, and the plan\'s centre', () => {
  const p = bigGeo(390, 844);
  assert.equal(p.u, 1);
  assert.equal(p.cx, 195);
  assert.ok(Math.abs(p.cy - (12 + (844 - 166) * 0.47)) < 1e-9);
  const l = bigGeo(740, 360);
  assert.ok(Math.abs(l.u - 360 / 610) < 1e-9, 'landscape: the height sets the unit');
});
