/**
 * 9bp.D (4.2.0): cleanSample removes the low swell before a card sound's hit, and starts and ends on 0.
 * 9bq (4.2.1): cleanSample also removes the steady 240 Hz mains hum.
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

/** Level of one frequency over `len` samples from `from`, by a single-bin DFT (amplitude). */
function levelAt(x: ArrayLike<number>, from: number, len: number, hz: number): number {
  let re = 0;
  let im = 0;
  for (let i = 0; i < len; i++) {
    const v = x[from + i] ?? 0;
    const ph = (2 * Math.PI * hz * i) / SR;
    re += v * Math.cos(ph);
    im -= v * Math.sin(ph);
  }
  return (2 / len) * Math.hypot(re, im);
}

/** A 240 Hz sine at 0.1 for the whole clip, plus a short broadband hit (5 ms decaying noise, peak 0.8) at 0.2 s. */
function humThenHit(): Float32Array {
  const n = Math.round(0.4 * SR);
  const x = new Float32Array(n);
  let seed = 12345;
  const hitStart = Math.round(0.2 * SR);
  const hitLen = Math.round(0.005 * SR);
  for (let i = 0; i < n; i++) {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    const noise = seed / 0x7fffffff * 2 - 1;
    const k = i - hitStart;
    const hit = k >= 0 && k < hitLen ? 0.8 * noise * Math.exp(-k / (0.0015 * SR)) : 0;
    x[i] = 0.1 * Math.sin((2 * Math.PI * 240 * i) / SR) + hit;
  }
  return x;
}

test('9bq: a 240 Hz hum under a card hit is removed, and the hit is kept', () => {
  const x = humThenHit();
  let inPeak = 0;
  for (const v of x) inPeak = Math.max(inPeak, Math.abs(v));
  const out = cleanSample(x, SR);
  let outPeak = 0;
  for (const v of out) outPeak = Math.max(outPeak, Math.abs(v));
  let hit = -1;
  for (let i = 0; i < out.length; i++) {
    if (Math.abs(out[i] ?? 0) >= 0.25 * outPeak) { hit = i; break; }
  }
  // Measure the hum over 0.1 s (24 full cycles of 240 Hz) after the hit and before the 20 ms fade-out.
  const len = Math.round(0.1 * SR);
  const humIn = levelAt(x, Math.round(0.25 * SR), len, 240);
  const humOut = levelAt(out, hit + Math.round(0.05 * SR), len, 240);
  assert.ok(humOut < 0.1 * humIn, `hum ${humOut} vs input ${humIn}`);
  assert.ok(outPeak >= 0.8 * inPeak, `peak ${outPeak} vs input ${inPeak}`);
});
