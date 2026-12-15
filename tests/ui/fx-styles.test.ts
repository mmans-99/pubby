/** 9bw.I (5.0.0, CODE.md 9bw): every table style has every field the opening, the logo and the slaps need, and every logo reads "Pubby". */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FX_STYLES, styleFonts, SCENE_CARDS } from '../../src/ui/fx/styles.ts';
import { THEMES } from '../../src/ui/theme.ts';

test('every table style has every field', () => {
  for (const t of THEMES) {
    const s = FX_STYLES[t];
    assert.ok(s, `${t} has a style`);
    assert.ok(s.name.length > 0, `${t} has a name`);
    assert.ok(s.bg.length >= 2, `${t} has background stops`);
    assert.match(s.glow, /^\d+,\d+,\d+$/, `${t} glow is r,g,b`);
    assert.equal(s.comet.length, 3, `${t} comet is r,g,b`);
    assert.ok(s.slap.f.length > 0 && s.slap.w > 0 && s.slap.s > 0, `${t} slap has a font, weight and size`);
    assert.ok(s.slap.in.length >= 1 && s.slap.txt.length >= 1, `${t} slap has colours`);
    assert.ok(s.logo.f.length > 0 && s.logo.face.length >= 1, `${t} logo has a font and face`);
  }
});

test('every logo reads "Pubby"', () => {
  for (const t of THEMES) assert.equal(FX_STYLES[t].logo.t, 'Pubby', `${t} logo`);
});

test('the classic slap font is Bangers; every style lists two fonts', () => {
  assert.equal(FX_STYLES.classic.slap.f, 'Bangers');
  for (const t of THEMES) assert.equal(styleFonts(t).length, 2, `${t} fonts`);
});

test('the splash pictures are the five cards the concept names', () => {
  assert.deepEqual(Object.keys(SCENE_CARDS).sort(), ['A', 'B', 'C', 'J', 'K']);
});
