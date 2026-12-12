/**
 * 9bp.D (4.2.0): clean a recorded card sound before it plays. The card-down, card-pull-up, card-pull-down and
 * card-pickup files have a low DC swell that rises for 130 to 200 ms before the hit (a hum or "whoomp" on a phone
 * speaker), and they start and end on non-zero samples (clicks). 9bq (4.2.1): a steady 240 Hz mains hum in the
 * recordings is removed with a notch filter. This module is pure: no AudioContext here.
 */

/** The high-pass corner: removes the DC and sub-bass swell (60 Hz). */
const HIGH_PASS_HZ = 60;
/** The mains hum to remove (9bq): 4 x 60 Hz, a steady tone under the card sounds. */
const HUM_HZ = 240;
/** The notch width (9bq): Q 4 takes the hum out and keeps the card sound. */
const HUM_Q = 4;
/** The hit is the first sample at this fraction of the peak (after the filter). */
const HIT_FRACTION = 0.25;
/** Keep this much before the hit (10 ms). */
const LEAD_MS = 10;
/** Linear fade-in (3 ms) and fade-out (20 ms) to exactly 0. */
const FADE_IN_MS = 3;
const FADE_OUT_MS = 20;

/**
 * Returns a cleaned copy of `data` (mono). DC blocker, 240 Hz notch (9bq), lead-in trimmed to 10 ms before the hit,
 * 3 ms fade-in and 20 ms fade-out, so the first and last samples are 0. An all-silent input comes back empty.
 */
export function cleanSample(data: Float32Array, sampleRate: number): Float32Array<ArrayBuffer> {
  const n = data.length;
  if (n === 0) return new Float32Array(0);
  // y[n] = x[n] - x[n-1] + R * y[n-1], with R = 1 - 2*pi*fc/fs. Starts from x[0] so there is no step at the start.
  const r = 1 - (2 * Math.PI * HIGH_PASS_HZ) / sampleRate;
  const dc = new Float32Array(n);
  let prevX = data[0] ?? 0;
  let prevY = 0;
  for (let i = 0; i < n; i++) {
    const x = data[i] ?? 0;
    const v = x - prevX + r * prevY;
    dc[i] = v;
    prevX = x;
    prevY = v;
  }
  // 9bq: biquad notch at HUM_HZ (RBJ cookbook), direct form I, state starts at 0.
  const w0 = (2 * Math.PI * HUM_HZ) / sampleRate;
  const alpha = Math.sin(w0) / (2 * HUM_Q);
  const cosW0 = Math.cos(w0);
  const a0 = 1 + alpha;
  const b0 = 1 / a0;
  const b1 = (-2 * cosW0) / a0;
  const b2 = 1 / a0;
  const a1 = (-2 * cosW0) / a0;
  const a2 = (1 - alpha) / a0;
  const y = new Float32Array(n);
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  let peak = 0;
  for (let i = 0; i < n; i++) {
    const x = dc[i] ?? 0;
    const v = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    y[i] = v;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = v;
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
