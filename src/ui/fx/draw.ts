/**
 * 9bw.A (5.0.0): pure drawing helpers for the opening, the menu logo and the other scenes.
 * Ported from design/animations/splash.src.html (the approved concept). The drawing code, numbers and
 * timings are the concept's; the only change is that the context is passed in rather than a global.
 */

import { FX_STYLES, type LogoRecipe, type SlapStyle } from './styles.ts';

export const TAU = Math.PI * 2;
/** Card width in the scenes' units (the concept's CW). */
export const CW = 104;
/** The menu logo block is drawn in these units (320 wide, 196 tall); see logo.ts. */
// 5.0.1 (user 2026-12-15: the logo was cut off): the box holds everything drawn, glow and the y's tail included.
// Measured in all six styles: x -170 to 169, y -98 to 134 (before BLOCK_DY). Was 320 x 196.
export const BLOCK_W = 344;
export const BLOCK_H = 236;

export const cl = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x);
export const seg = (t: number, a: number, b: number): number => cl((t - a) / (b - a));
export const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
export const out = (x: number): number => 1 - (1 - x) ** 3;
export const io = (x: number): number => (x < 0.5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2);
export const back = (x: number, s = 1.7): number => 1 + (s + 1) * (x - 1) ** 3 + s * (x - 1) ** 2;
/** A fixed pseudo-random number in [0, 1) for index i. */
export function rnd(i: number): number {
  const x = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
}

/** A card picture, rounded and with a soft shadow, ready to draw (the concept's cardSprite). */
export function cardSprite(im: CanvasImageSource, r: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  const p = 30;
  const m = document.createElement('canvas');
  m.width = 400;
  m.height = 560;
  let x = m.getContext('2d')!;
  x.beginPath();
  x.roundRect(1, 1, 398, 558, 400 * r);
  x.clip();
  x.drawImage(im, 0, 0, 400, 560);
  c.width = 460;
  c.height = 620;
  x = c.getContext('2d')!;
  x.shadowColor = 'rgba(0,0,0,.5)';
  x.shadowBlur = 22;
  x.shadowOffsetY = 9;
  x.drawImage(m, p, p);
  return c;
}

/** 9bw.H (5.2.0): optional sizes for a logo word (the menu logo passes none). */
export interface LogoOpts {
  /** The widest the word may be, in units (default 292). */
  readonly max?: number;
  /** The canvas width in units (default 420). */
  readonly cw?: number;
  /** The supersampling factor (default 4). */
  readonly q?: number;
}

export interface LogoSprite {
  /** The whole logo, with its rim, sides and face. */
  readonly c: HTMLCanvasElement;
  /** The face alone (the shine that sweeps across it uses this). */
  readonly f: HTMLCanvasElement;
  readonly w: number;
  readonly h: number;
}

/** Raised logo: rim, stacked side layers, then a face with a lit top edge and shaded bottom edge (the concept's logoSprite). */
export function logoSprite(L: LogoRecipe, o: LogoOpts = {}): LogoSprite {
  // 9bw.H (5.2.0): the big words pass their own width limit, canvas width and quality (build_moments.py's patches).
  const q = o.q ?? 4;
  const w = o.cw ?? 420;
  const h = 170;
  const max = o.max ?? 292;
  const c = document.createElement('canvas');
  c.width = w * q;
  c.height = h * q;
  const x = c.getContext('2d')!;
  const set = (cx: CanvasRenderingContext2D, s: number): void => {
    cx.font = `${L.w} ${s}px "${L.f}"`;
    cx.letterSpacing = L.ls + 'px';
    cx.textBaseline = 'alphabetic';
    cx.lineJoin = 'round';
  };
  set(x, L.s);
  const fs = L.s * Math.min(1, max / x.measureText(L.t).width);
  x.scale(q, q);
  set(x, fs);
  const fw = x.measureText(L.t).width;
  const cap = x.measureText('P').actualBoundingBoxAscent;
  const X = w / 2 - fw / 2;
  const Y = h / 2 + cap / 2 - 4;
  // Draws the word at a vertical offset; stroke = outline, otherwise fill.
  const put = (cx: CanvasRenderingContext2D, dy: number, stroke: boolean): void => {
    if (stroke) cx.strokeText(L.t, X, Y + dy);
    else cx.fillText(L.t, X, Y + dy);
  };
  x.save();
  x.shadowColor = L.glow || 'rgba(0,0,0,.6)';
  x.shadowBlur = (L.glow ? 22 : 16) * q;
  x.shadowOffsetY = (L.glow ? 0 : 8) * q;
  x.lineWidth = 8;
  x.strokeStyle = x.fillStyle = L.rim;
  put(x, L.d, true);
  x.restore();
  x.lineWidth = 8;
  x.strokeStyle = L.rim;
  for (let i = L.d; i >= 0; i--) put(x, i, true);
  if (L.line) {
    x.lineWidth = 10.5;
    x.globalCompositeOperation = 'destination-over';
    x.strokeStyle = L.line;
    for (let i = L.d; i >= 0; i--) put(x, i, true);
    x.globalCompositeOperation = 'source-over';
  }
  const hex = (a: string, b: string, k: number): string =>
    'rgb(' + [1, 3, 5].map((i) => Math.round(mix(parseInt(a.substr(i, 2), 16), parseInt(b.substr(i, 2), 16), k))).join(',') + ')';
  for (let i = L.d * 2; i > 0; i--) {
    x.fillStyle = hex(L.side[0]!, L.side[1]!, i / (L.d * 2));
    put(x, i / 2, false);
  }
  const f = document.createElement('canvas');
  f.width = c.width;
  f.height = c.height;
  const y = f.getContext('2d')!;
  y.scale(q, q);
  set(y, fs);
  y.fillStyle = '#fff';
  put(y, 0, false);
  y.globalCompositeOperation = 'source-atop';
  y.fillStyle = L.hi;
  y.fillRect(0, 0, w, h);
  // Shaded lower edge, then the face inset from both.
  const layer = (fill: string, dx: number, dy: number): void => {
    const n = document.createElement('canvas');
    n.width = c.width;
    n.height = c.height;
    const z = n.getContext('2d')!;
    z.scale(q, q);
    set(z, fs);
    z.fillStyle = fill;
    z.fillText(L.t, X + dx, Y + dy);
    y.save();
    y.setTransform(1, 0, 0, 1, 0, 0);
    y.drawImage(n, 0, 0);
    y.restore();
  };
  layer(L.lo, 1.1, 1.5);
  const n = document.createElement('canvas');
  n.width = c.width;
  n.height = c.height;
  const z = n.getContext('2d')!;
  z.scale(q, q);
  set(z, fs);
  const gr = z.createLinearGradient(0, Y - cap, 0, Y + cap * 0.22);
  [0, 0.42, 0.56, 1].forEach((s, i) => gr.addColorStop(s, L.face[i]!));
  z.fillStyle = gr;
  z.fillText(L.t, X, Y);
  z.globalCompositeOperation = 'destination-in';
  z.fillText(L.t, X + 0.9, Y + 1.3);
  z.fillText(L.t, X - 0.3, Y - 1.1);
  y.drawImage(n, 0, 0, w, h);
  y.globalCompositeOperation = 'source-over';
  x.drawImage(f, 0, 0, w, h);
  return { c, f, w, h };
}

/** Draws a card picture at (x, y), turned by r, scaled by s, with alpha a (the concept's card()). */
export function drawCard(g: CanvasRenderingContext2D, sprite: CanvasImageSource, x: number, y: number, r: number, s = 1, a = 1, flip = 1): void {
  if (a <= 0) return;
  g.save();
  g.globalAlpha *= a;
  g.translate(x, y);
  g.rotate(r);
  g.scale(s * flip, s);
  const q = CW / 400;
  g.drawImage(sprite, -230 * q, -310 * q, 460 * q, 620 * q);
  g.restore();
}

/** A five-point star (the concept's star). */
export function star(g: CanvasRenderingContext2D, x: number, y: number, R: number, r: number, rot: number): void {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = rot + (i * Math.PI) / 5;
    const d = i % 2 ? r : R;
    g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  g.closePath();
}

/** The jagged outline of the SLAP! burst (the concept's spikes). */
export function spikes(g: CanvasRenderingContext2D, R: number): void {
  g.beginPath();
  const n = 17;
  for (let i = 0; i < n * 2; i++) {
    const a = (i / n) * Math.PI - 0.1;
    const d = i % 2 ? R * (0.62 + 0.06 * rnd(i + 4)) : R * (0.88 + 0.24 * rnd(i * 3 + 4));
    g.lineTo(Math.cos(a) * d * 1.16, Math.sin(a) * d * 0.86);
  }
  g.closePath();
}

/** One cloud puff of the SLAP! burst; dark is the burst's outer colour (the concept's puff). */
export function puff(g: CanvasRenderingContext2D, x: number, y: number, s: number, dark: string): void {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  const b = [[0, 0, 15], [-14, 5, 11], [14, 4, 12], [-6, -10, 11], [8, -9, 10], [2, 9, 11]];
  for (const [c, e] of [[dark, 2], ['#fff', 0]] as const) {
    g.fillStyle = c;
    for (const [p, q, r] of b) {
      g.beginPath();
      g.arc(p!, q!, r! + e, 0, TAU);
      g.fill();
    }
  }
  g.fillStyle = '#dfe4e0';
  g.beginPath();
  g.arc(5, 9, 7, 0, TAU);
  g.fill();
  g.restore();
}

/** The dark outer colour of the burst's puffs (the concept's rule: Speakeasy and Neon keep their own). */
export function puffDark(s: SlapStyle): string {
  return s.out === '#d8b65c' || s.out === '#3ee6ff' ? s.out : '#1d1d1b';
}

/**
 * The SLAP! burst: it bangs in at `hit`, puffs out, and fades after `boom`. Everything is a function of t (seconds).
 * (The concept's slap(t); `c` is the style's slap block.)
 * 9bw.F (5.1.0): `word: false` draws the burst alone (the slap scene draws the word on top of the card, 9bw.F.2).
 */
export function slapBurst(g: CanvasRenderingContext2D, t: number, c: SlapStyle, hit: number, boom: number, word = true): void {
  const inn = seg(t, hit, hit + 0.17);
  const gone = seg(t, boom + 0.06, boom + 0.32);
  if (!inn || gone >= 1) return;
  const s = Math.max(0.001, 0.88 * back(inn, 2.6) * (1 + 0.025 * Math.sin((t - hit) * 34) * (1 - gone)) * (1 - gone ** 2));
  const dark = puffDark(c);
  for (let i = 0; i < 6; i++) {
    const a = [-2.45, -0.75, 0.62, 2.5, -0.2, 3.3][i]!;
    const d = mix(60, i > 3 ? 150 : 138, out(seg(t, hit, hit + 0.35)));
    const z = mix(0.3, [1.25, 1.05, 1.2, 1.05, 0.6, 0.6][i]!, out(seg(t, hit, hit + 0.22))) * (1 - seg(t, boom, boom + 0.24) ** 2);
    if (z > 0.02) puff(g, Math.cos(a) * d * 1.02, Math.sin(a) * d * 0.8 - 8 * seg(t, hit, boom), z, dark);
  }
  g.save();
  g.scale(s, s);
  g.rotate(-0.05);
  g.lineJoin = 'round';
  g.save();
  g.translate(5, 7);
  spikes(g, 140);
  g.fillStyle = 'rgba(0,0,0,.35)';
  g.fill();
  g.restore();
  spikes(g, 140);
  g.fillStyle = c.edge;
  g.fill();
  g.lineWidth = 6;
  g.strokeStyle = c.out;
  g.stroke();
  spikes(g, 114);
  const q = g.createRadialGradient(0, 0, 10, 0, 0, 120);
  c.in.forEach((k, i) => q.addColorStop([0, 0.55, 1][i]!, k));
  g.fillStyle = q;
  g.fill();
  g.rotate(-0.1);
  if (!word) {
    g.restore();
    return;
  }
  g.font = `${c.w} ${c.s}px "${c.f}"`;
  g.letterSpacing = '0px';
  const m = g.measureText('SLAP!').width;
  const z = Math.min(1, 196 / m);
  g.scale(z, z);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineWidth = 17;
  g.strokeStyle = c.st;
  g.strokeText('SLAP!', 4, 9);
  g.strokeText('SLAP!', 0, 3);
  const f = g.createLinearGradient(0, -38, 0, 42);
  c.txt.forEach((k, i) => f.addColorStop(i / 2, k));
  g.fillStyle = f;
  g.fillText('SLAP!', 0, 3);
  g.restore();
}

/** The comet's path: a loop round the table (the concept's path). */
export function cometPath(p: number): [number, number] {
  const a = 0.75 + p * TAU * 1.02;
  const R = mix(170, 160, p);
  return [Math.cos(a) * R, Math.sin(a) * R * 0.95];
}

/** The comet that streaks round the table before the opening's burst (the concept's comet). */
export function comet(g: CanvasRenderingContext2D, t: number, rgb: readonly [number, number, number]): void {
  const A = 1.78;
  const B = 2.6;
  if (t < A || t > 3.2) return;
  const p = seg(t, A, B);
  const e = (x: number): number => x * x * (3 - 2 * x);
  const col = (k: number, a: number): string => `rgba(${rgb.map((v) => mix(v, 255, k * k * 0.6) | 0)},${a})`;
  if (t < B + 0.15) {
    const fade = 1 - seg(t, B - 0.1, B + 0.15);
    for (let i = 0; i < 34; i++) {
      const q = e(p) - i * 0.0075;
      if (q < 0) break;
      const [x, y] = cometPath(q);
      const [x2, y2] = cometPath(q + 0.0085);
      const k = 1 - i / 34;
      g.strokeStyle = col(k, k ** 1.5 * fade);
      g.lineWidth = 6.5 * k + 0.4;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x2, y2);
      g.stroke();
    }
    const [x, y] = cometPath(e(p));
    const q = g.createRadialGradient(x, y, 0, x, y, 22);
    q.addColorStop(0, col(1, fade));
    q.addColorStop(0.3, col(0.4, 0.5 * fade));
    q.addColorStop(1, col(0, 0));
    g.fillStyle = q;
    g.fillRect(x - 22, y - 22, 44, 44);
  }
  for (let i = 0; i < 70; i++) {
    const b = A + ((B - A) * i) / 70;
    const age = t - b;
    const L = 0.3 + 0.35 * rnd(i);
    if (age < 0 || age > L) continue;
    const [x, y] = cometPath(e(i / 70));
    const k = 1 - age / L;
    g.fillStyle = col(rnd(i + 9), k);
    g.beginPath();
    g.arc(x + (rnd(i + 3) - 0.5) * 100 * age, y + (rnd(i + 5) - 0.5) * 100 * age + 26 * age * age, (0.8 + 1.8 * rnd(i + 7)) * k, 0, TAU);
    g.fill();
  }
}
