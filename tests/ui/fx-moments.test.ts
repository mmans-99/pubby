/** 9bw.F, 9bw.G, 9bw.E (5.1.0, CODE.md 9bw): the scene lengths and holds, and a flight that a redraw does not restart. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { slapScene, jokerScene, JOKER_S, SLAP_SCALE, SLAP_TIMES, type SlapOpts, type JokerOpts } from '../../src/ui/fx/moments.ts';
import { noteFlight, flightsRunning, clearFlights, FLIGHT_MS, FLY_MS, cardKey, flightFrames, cardRectOf } from '../../src/ui/fx/flights.ts';
import { FX_STYLES } from '../../src/ui/fx/styles.ts';

const geo = { cx: 200, cy: 300, k: 1 };
const noop = (): void => undefined;
function slap(pace: 'full' | 'short', cards: number, waitWhile?: () => boolean): SlapOpts {
  const piece = (i: number) => ({ id: `hearts-${i + 2}`, x: i * 10, y: 0, r: 0, s: 0.62 });
  return {
    theme: 'classic', pace, geo,
    trick: Array.from({ length: cards }, (_, i) => piece(i)),
    from: { x: 0, y: 200, r: 0, s: 0.82, seat: false },
    target: { x: -150, y: 0 },
    plate: 'Ana slapped Ben', font: 'sans-serif', waitWhile,
    onHit: noop, onFly: noop, onRock: noop, onEnd: noop,
  };
}

test('a short slap with three cards lasts 1.35 s, with no hold', () => {
  const s = slapScene(slap('short', 3));
  assert.ok(Math.abs(s.length - 1.35) < 1e-9, `length ${s.length}`);
  assert.equal(s.hold, undefined);
});

test('a full slap holds just before its burst until the pop-up closes', () => {
  let open = true;
  const s = slapScene(slap('full', 3, () => open));
  assert.ok(s.hold, 'full holds');
  assert.ok(s.hold!.at < 1.2 && s.hold!.at > 1.1, `hold at ${s.hold!.at}`);
  assert.equal(s.hold!.until(), false, 'still open: keep holding');
  open = false;
  assert.equal(s.hold!.until(), true, 'closed: go on');
});

test('9bw.Q.1: a short slap with waitWhile holds at boom - 0.02 and plays on once it is false', () => {
  let wait = true;
  const s = slapScene(slap('short', 3, () => wait));
  assert.ok(s.hold, 'short holds when waitWhile is given');
  assert.ok(Math.abs(s.hold!.at - (SLAP_TIMES.short.boom - 0.02)) < 1e-9, `hold at ${s.hold!.at}`);
  assert.equal(s.hold!.until(), false, 'still waiting: keep holding');
  wait = false;
  assert.equal(s.hold!.until(), true, 'no longer waiting: go on');
});

test('9bw.Q.1: without waitWhile a short slap does not hold', () => {
  assert.equal(slapScene(slap('short', 3)).hold, undefined);
});

test('a full slap without a pop-up does not hold', () => {
  assert.equal(slapScene(slap('full', 2)).hold, undefined);
});

test('the cards go to the seat 60 ms apart, at most 240 ms between the first and the last', () => {
  const two = slapScene(slap('short', 2)).length;
  const five = slapScene(slap('short', 5)).length;
  assert.ok(Math.abs(five - two - (0.24 - 0.06)) < 1e-9, `two ${two} five ${five}`);
});

test('the joker scenes are 2.0 s (full) and 1.0 s (short)', () => {
  assert.equal(JOKER_S.full, 2.0);
  assert.equal(JOKER_S.short, 1.0);
  const j = (pace: 'full' | 'short'): JokerOpts => ({
    theme: 'pub', pace, geo,
    from: { x: 0, y: 200, r: 0, s: 0.82, seat: false }, target: { x: 0, y: -100, r: 0, s: 0.62 }, onEnd: noop,
  });
  assert.equal(jokerScene(j('full')).length, 2.0);
  assert.equal(jokerScene(j('short')).length, 1.0);
});

test('a flight keeps its start time when the page is drawn again', () => {
  clearFlights();
  const from = { x: 10, y: 20, w: 60, h: 84, seat: false, turn: 0, cw: 60 };
  noteFlight(cardKey(2, 1, 0), from, 1000, false);
  // A redraw calls noteFlight again for the same move: the start stays at 1000.
  noteFlight(cardKey(2, 1, 0), from, 1000, false);
  assert.equal(FLIGHT_MS, 420, 'travel 300 ms and settle 120 ms');
  assert.equal(flightsRunning(1000 + FLIGHT_MS - 1), 1, 'still flying just before the end');
  assert.equal(flightsRunning(1000 + FLIGHT_MS), 0, 'done at 420 ms');
  clearFlights();
});

test('a flight is a 10-step path then a settle, ending at rest (9bw.P.4)', () => {
  const f = flightFrames({ dx: 100, dy: -50, rot: 0, r0: 0, s0: 1.2, seat: false });
  assert.equal(f.length, 13, 'eleven samples of the travel and two settle frames');
  assert.equal(f[0]!.offset, 0);
  assert.equal(f[f.length - 1]!.offset, 1);
  assert.equal(f[f.length - 1]!.transform, 'none');
  assert.ok(f.every((x, i) => i === 0 || x.offset > f[i - 1]!.offset), 'offsets rise');
  assert.ok(Math.abs(f[10]!.offset - FLY_MS / FLIGHT_MS) < 1e-9, 'the travel ends at 300 ms');
  assert.equal(f[10]!.transform, 'translate(0.00px, 0.00px) rotate(0.00deg) scale(1.0000, 1.0000)', 'lands at rest');
});

test('the flight arcs 18 px up half way, and a seat card turns over edge-on at a third', () => {
  const up = flightFrames({ dx: 0, dy: 0, rot: 0, r0: 0, s0: 1, seat: false })[5]!;
  assert.match(up.transform, /translate\(0\.00px, -18\.00px\)/, 'lift of 18 px at half way');
  const seat = flightFrames({ dx: 0, dy: 0, rot: 0, r0: 0, s0: 0.68, seat: true });
  const edge = seat[3]!; // q = 0.3 is close to a third; q = 1/3 is between samples 3 and 4
  assert.match(edge.transform, /scale\(-?0\.\d+, /, 'the scaleX is near zero');
  assert.ok(seat[0]!.transform.includes('scale(-0.6800, 0.6800)'), 'starts mirrored at 0.68 (the cover hides it)');
});

test('a turned card moves its offsets by −rot, so the flight lands where the card is', () => {
  const rot = 30;
  const f = flightFrames({ dx: 80, dy: 0, rot, r0: rot, s0: 1, seat: false })[0]!;
  const m = /translate\((-?[\d.]+)px, (-?[\d.]+)px\)/.exec(f.transform)!;
  const lx = Number(m[1]);
  const ly = Number(m[2]);
  // The element is turned by rot: its own frame maps the local offset back to the screen by R(rot).
  const a = (rot * Math.PI) / 180;
  const vx = lx * Math.cos(a) - ly * Math.sin(a);
  const vy = lx * Math.sin(a) + ly * Math.cos(a);
  assert.ok(Math.abs(vx - 80) < 0.05 && Math.abs(vy) < 0.05, `screen offset ${vx}, ${vy}`);
});

test('a quiet move (Fast forward or Skip) notes no flight', () => {
  clearFlights();
  noteFlight(cardKey(1, 0, 0), { x: 0, y: 0, w: 10, h: 10, seat: false, turn: 0, cw: 10 }, 0, true);
  assert.equal(flightsRunning(1), 0);
  clearFlights();
});

/** A fake 2D context that records the fill colour of every fill (a gradient is recorded as an object). */
function recordingContext(): { g: CanvasRenderingContext2D; fills: unknown[] } {
  const fills: unknown[] = [];
  let fillStyle: unknown = '#000';
  const g = new Proxy({}, {
    get(_t, prop) {
      if (prop === 'fillStyle') return fillStyle;
      if (prop === 'fill') return () => { fills.push(fillStyle); };
      if (prop === 'measureText') return () => ({ width: 50 });
      if (prop === 'createRadialGradient' || prop === 'createLinearGradient') return () => ({ addColorStop: () => undefined });
      return () => undefined;
    },
    set(_t, prop, value) {
      if (prop === 'fillStyle') fillStyle = value;
      return true;
    },
  });
  return { g: g as unknown as CanvasRenderingContext2D, fills };
}

test('9bw.P.1: the slapping card is drawn after the burst, so it is in front (full and short)', () => {
  // No pictures in node: a picture that fails to load is drawn as the back (a scene never waits for one).
  (globalThis as Record<string, unknown>).Image = class {
    onerror: (() => void) | null = null;
    set src(_v: string) { setTimeout(() => this.onerror?.(), 0); }
  };
  for (const pace of ['full', 'short'] as const) {
    const o = slap(pace, 3);
    const scene = slapScene(o);
    const { g, fills } = recordingContext();
    scene.draw(g, SLAP_TIMES[pace].hit + 0.3);
    const cardColour = FX_STYLES.classic.logo.side[0] ?? '#444';
    const cardFills = fills.map((c, i) => (c === cardColour ? i : -1)).filter((i) => i >= 0);
    const burstFills = fills.map((c, i) => (c === FX_STYLES.classic.slap.edge || typeof c === 'object' ? i : -1)).filter((i) => i >= 0);
    assert.ok(cardFills.length > 0, `${pace}: the card is drawn`);
    assert.ok(burstFills.length > 0, `${pace}: the burst is drawn`);
    assert.ok(Math.max(...burstFills) < cardFills[cardFills.length - 1]!, `${pace}: the card comes after the burst`);
  }
});

test('9bw.Q.3: the burst, ring and boom stars are drawn at the scene scale Z (full 1.15, short 0.9)', () => {
  for (const pace of ['full', 'short'] as const) {
    const scales: number[] = [];
    const g = new Proxy({}, {
      get(_t, prop) {
        if (prop === 'scale') return (x: number) => { scales.push(x); };
        if (prop === 'createRadialGradient' || prop === 'createLinearGradient') return () => ({ addColorStop: () => undefined });
        if (prop === 'measureText') return () => ({ width: 50 });
        return () => undefined;
      },
      set: () => true,
    }) as unknown as CanvasRenderingContext2D;
    // A time after the burst starts, so the boom stars are drawn too.
    slapScene(slap(pace, 3)).draw(g, SLAP_TIMES[pace].boom + 0.2);
    assert.ok(scales.includes(SLAP_SCALE[pace].z), `${pace}: scaled by Z ${SLAP_SCALE[pace].z}, got ${scales.join(',')}`);
  }
  assert.equal(SLAP_SCALE.full.z, 1.15);
  assert.equal(SLAP_SCALE.short.z, 0.9);
});

// 9bw.R (5.1.3): a trick card's size is its own size (offset), not its turned outline; its centre stays on the page.
test('9bw.R: cardRectOf keeps the turned card\'s centre and takes its size from the offset size', () => {
  const stub = {
    offsetWidth: 100,
    offsetHeight: 140,
    getBoundingClientRect: () => ({ left: 300, top: 200, width: 130, height: 170, right: 430, bottom: 370, x: 300, y: 200, toJSON: () => ({}) }),
  } as unknown as Element;
  const r = cardRectOf(stub);
  assert.ok(r, 'a rectangle');
  assert.equal(r!.w, 100, 'width is the card\'s own width, not the turned outline');
  assert.equal(r!.h, 140, 'height is the card\'s own height');
  assert.equal(r!.x + r!.w / 2, 300 + 130 / 2, 'centre x kept');
  assert.equal(r!.y + r!.h / 2, 200 + 170 / 2, 'centre y kept');
  assert.equal(cardRectOf(null), null, 'no element: null');
  const empty = { offsetWidth: 0, offsetHeight: 0, getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0 }) } as unknown as Element;
  assert.equal(cardRectOf(empty), null, 'no size: null');
});
