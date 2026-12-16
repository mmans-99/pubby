/** 9bx (5.3.0): the "Tap to start" gate in the opening. The timing is pure; the logo must never step between frames. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GATE, floatPx, gateOn, logoBottom, placeAt, wordsTop, type PlaceInput } from '../../src/ui/fx/tapstart.ts';
import { io, seg } from '../../src/ui/fx/draw.ts';

// The opening's SLIDE (splash.ts) and the screen height used for the position numbers below.
const SLIDE = 2.78;
const DY = 300;
const base = { slide: SLIDE, gate: true, u: 1, hold: 0, tapFloat: null } satisfies PlaceInput;

/** The logo's screen offset from the middle: its lift plus the slide to a dock DY px below. */
function offset(t: number, p: PlaceInput): number {
  const q = placeAt(t, p);
  return q.lift + (DY - q.lift) * q.k;
}

const ON = { short: false, motion: true, tappedEarly: false };

test('9bx.G.1: the gate is on in the long opening, music on or off, sound blocked or not', () => {
  assert.equal(gateOn(ON), true);
  assert.equal(gateOn({ ...ON, short: true }), false, 'a join link never waits');
  assert.equal(gateOn({ ...ON, motion: false }), false, 'reduced motion: no opening, no gate');
  assert.equal(gateOn({ ...ON, tappedEarly: true }), false, 'a tap during the opening goes straight to the slide');
  // The music and the sound no longer decide it (they are not inputs any more).
  assert.equal(gateOn({ ...ON, tappedEarly: false }), true, 'music off or sound allowed: still waits');
});

test('with the gate off, the logo is exactly the 5.2.3 timeline', () => {
  for (let t = 0; t <= 3.8; t += 0.005) {
    const q = placeAt(t, { ...base, gate: false });
    assert.equal(q.tau, t);
    assert.equal(q.lift, 0);
    assert.equal(q.k, io(seg(t, SLIDE, SLIDE + 0.6)));
  }
});

test('the rise is 30 units times u, eased, and the logo does not move before the slide', () => {
  assert.equal(placeAt(SLIDE - 0.2, base).lift, 0);
  assert.equal(placeAt(SLIDE + GATE, base).lift, -30 * base.u, 'the rise ends at 30 units up');
  assert.equal(placeAt(SLIDE + GATE / 2, { ...base, u: 2 }).lift, -60 * io(0.5));
  assert.equal(placeAt(SLIDE + 0.1, base).tau, SLIDE, 'the rest of the opening waits at the slide');
});

test('the float starts at 0 and stays within 3 px', () => {
  assert.equal(floatPx(0), 0);
  let max = 0;
  for (let h = 0; h < 12; h += 0.001) max = Math.max(max, Math.abs(floatPx(h)));
  assert.ok(max <= 3 + 1e-9 && max > 2.9, `float amplitude ${max}`);
});

test('the logo is continuous through the rise, the wait and the slide (no step over 1 px per 1 ms)', () => {
  const step = (sample: (i: number) => number, n: number): number => {
    let worst = 0;
    for (let i = 1; i <= n; i++) worst = Math.max(worst, Math.abs(sample(i) - sample(i - 1)));
    return worst;
  };
  // The rise, from just before the slide to the hold.
  const riseWorst = step((i) => offset(SLIDE - 0.5 + i * 0.001, base), 500 + 450);
  assert.ok(riseWorst < 1, `rise step ${riseWorst}`);
  // The wait: the scene time stands still, the float moves with its own clock.
  const holdWorst = step((i) => offset(SLIDE + GATE, { ...base, hold: i * 0.001 }), 5000);
  assert.ok(holdWorst < 1, `hold step ${holdWorst}`);
  // The tap: the float frozen at the tap, then the slide on from the same place.
  const hTap = 1.7;
  const before = offset(SLIDE + GATE, { ...base, hold: hTap - 0.001 });
  const after = offset(SLIDE + GATE + 0.001, { ...base, hold: hTap, tapFloat: floatPx(hTap) });
  assert.ok(Math.abs(after - before) < 1, `tap step ${after - before}`);
  // The slide from the tap: the first 50 ms (the joint) move under 1 px per ms; the slide's own speed after that is
  // 5.2.3's, so the rest only has to move steadily towards the dock.
  let prev = after;
  for (let i = 1; i <= 600; i++) {
    const now = offset(SLIDE + GATE + 0.001 + i * 0.001, { ...base, hold: hTap, tapFloat: floatPx(hTap) });
    if (i <= 50) assert.ok(Math.abs(now - prev) < 1, `slide joint step at ${i} ms: ${now - prev}`);
    assert.ok(now >= prev - 1e-9, `the slide goes one way at ${i} ms`);
    prev = now;
  }
  assert.ok(Math.abs(prev - DY) < 1, `the slide ends at the dock, ${prev}`);
});

test('after the tap the timeline resumes at 5.2.3 time (tau = t - GATE)', () => {
  const q = placeAt(SLIDE + GATE + 1.0, { ...base, hold: 9, tapFloat: 0 });
  assert.ok(Math.abs(q.tau - (SLIDE + 1.0)) < 1e-9);
  assert.equal(q.k, 1);
});

test('the words sit 40 px under the painted logo and stay 24 px inside the screen', () => {
  // 5.3.0 numbers: the word's bottom at rest for a 236-unit block scaled by u * 1.04.
  const bottom = logoBottom(800, -30, 1.04, 50);
  assert.equal(wordsTop(bottom, 30, 800), bottom + 40);
  assert.equal(wordsTop(-40, 40, 800), 24, "never above the top edge");
  assert.equal(wordsTop(790, 40, 800), 800 - 24 - 40, 'never below the bottom edge');
});
