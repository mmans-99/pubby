/**
 * 9bp.D (4.2.0): cleanSample removes the low swell before a card sound's hit, and starts and ends on 0.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanSample } from '../../src/audio/clean.ts';

const SR = 44100;

/** A DC offset that ramps to -0.25 over the first 0.2 s, then a 1 kHz hit at 0.2 s that decays. */
function swellThenHit(): Float32Array {
  const n = Math.round(0.4 * SR);
  const x = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const offset = -0.25 * Math.min(1, t / 0.2);
    const hit = t >= 0.2 ? 0.8 * Math.sin(2 * Math.PI * 1000 * (t - 0.2)) * Math.exp(-(t - 0.2) / 0.02) : 0;
    x[i] = offset + hit;
  }
  return x;
}

test('9bp.D: the cleaned sound has no DC (mean near 0), starts and ends on 0', () => {
  const out = cleanSample(swellThenHit(), SR);
  const mean = out.reduce((a, v) => a + v, 0) / out.length;
  assert.ok(Math.abs(mean) < 0.02, `mean ${mean}`);
  assert.equal(out[0], 0);
  assert.equal(out[out.length - 1], 0);
});

test('9bp.D: the hit is within 15 ms of the start, after the lead-in is trimmed', () => {
  const out = cleanSample(swellThenHit(), SR);
  let peak = 0;
  for (const v of out) peak = Math.max(peak, Math.abs(v));
  let first = -1;
  for (let i = 0; i < out.length; i++) {
    if (Math.abs(out[i] ?? 0) >= 0.25 * peak) { first = i; break; }
  }
  assert.ok(first >= 0 && first <= 0.015 * SR, `hit at sample ${first}`);
});

test('9bp.D: a silent or empty sound comes back empty (never a buffer of junk)', () => {
  assert.equal(cleanSample(new Float32Array(0), SR).length, 0);
  assert.equal(cleanSample(new Float32Array(1000), SR).length, 0);
});
