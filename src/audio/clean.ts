/**
 * 9bp.D (4.2.0): clean a recorded card sound before it plays. The card-down, card-pull-up, card-pull-down and
 * card-pickup files have a low DC swell that rises for 130 to 200 ms before the hit (a hum or "whoomp" on a phone
 * speaker), and they start and end on non-zero samples (clicks). This module is pure: no AudioContext here.
 */

/** The high-pass corner: removes the DC and sub-bass swell (60 Hz). */
const HIGH_PASS_HZ = 60;
/** The hit is the first sample at this fraction of the peak (after the filter). */
const HIT_FRACTION = 0.25;
/** Keep this much before the hit (10 ms). */
const LEAD_MS = 10;
/** Linear fade-in (3 ms) and fade-out (20 ms) to exactly 0. */
const FADE_IN_MS = 3;
const FADE_OUT_MS = 20;

/**
 * Returns a cleaned copy of `data` (mono). DC blocker, lead-in trimmed to 10 ms before the hit, 3 ms fade-in and
 * 20 ms fade-out, so the first and last samples are 0. An all-silent input comes back empty.
 */
export function cleanSample(data: Float32Array, sampleRate: number): Float32Array<ArrayBuffer> {
  const n = data.length;
  if (n === 0) return new Float32Array(0);
  // y[n] = x[n] - x[n-1] + R * y[n-1], with R = 1 - 2*pi*fc/fs. Starts from x[0] so there is no step at the start.
  const r = 1 - (2 * Math.PI * HIGH_PASS_HZ) / sampleRate;
  const y = new Float32Array(n);
  let prevX = data[0] ?? 0;
  let prevY = 0;
  let peak = 0;
  for (let i = 0; i < n; i++) {
    const x = data[i] ?? 0;
    const v = x - prevX + r * prevY;
    y[i] = v;
    prevX = x;
    prevY = v;
    peak = Math.max(peak, Math.abs(v));
  }
  if (peak === 0) return new Float32Array(0);
  let hit = 0;
  for (let i = 0; i < n; i++) {
    if (Math.abs(y[i] ?? 0) >= HIT_FRACTION * peak) { hit = i; break; }
  }
  const start = Math.max(0, hit - Math.round((LEAD_MS / 1000) * sampleRate));
  const out = y.slice(start);
  const len = out.length;
  const fadeIn = Math.max(1, Math.round((FADE_IN_MS / 1000) * sampleRate));
  const fadeOut = Math.max(1, Math.round((FADE_OUT_MS / 1000) * sampleRate));
  for (let i = 0; i < len; i++) {
    let g = 1;
    if (i < fadeIn) g = Math.min(g, i / fadeIn);
    const fromEnd = len - 1 - i;
    if (fromEnd < fadeOut) g = Math.min(g, fromEnd / fadeOut);
    out[i] = (out[i] ?? 0) * g;
  }
  // The first and last samples are exactly 0 (the fades reach 0 at the two ends).
  if (len > 0) { out[0] = 0; out[len - 1] = 0; }
  return out;
}
