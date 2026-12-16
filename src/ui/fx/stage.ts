/**
 * 9bw.A (5.0.0): the one canvas the scenes draw on (the opening, and the later moment scenes).
 *
 * The canvas is appended to <body>, outside #app: paint() rebuilds #app on every change, and a scene must not
 * be cut off by a redraw. It is fixed over the whole screen, does not take taps (pointer-events: none), sits
 * above the table and hand and below the sheets and pop-ups (z-index in styles.css, .fx-stage).
 *
 * One scene at a time: a new scene finishes the old one. A scene is a function of time t (seconds from its
 * start), so it can be tested without a game. finish() jumps to the end, runs the scene's end() and clears the
 * canvas. It also finishes when the window is resized or hidden, so nothing is left half-drawn, unless the scene
 * asks to be kept (9bx.5, 9bx.G.3): then a resize lays it out again and a hidden page pauses it.
 */

export interface Scene {
  /** The scene's length in seconds. */
  readonly length: number;
  /** Draws the scene at time t (CSS pixels; the context is already scaled for the device pixel ratio). */
  draw(g: CanvasRenderingContext2D, t: number): void;
  /** Runs once when the scene ends, however it ends (the last frame has been drawn). */
  end?(): void;
  /**
   * 9bw.F (5.1.0): a full slap holds at `at` (its last moment before the burst) until `until()` is true
   * (its pop-up has closed). The clock stops there; `onHold` runs once when it stops.
   */
  readonly hold?: { readonly at: number; until(): boolean; onHold?(): void };
  /**
   * 9bx.5 (5.3.0), 9bx.G.3 (5.3.1): while this returns true (the long opening) a resize or a hidden page does not
   * end the scene; a resize sizes the canvas again and draws the scene again, and a hidden page pauses it.
   */
  keep?(): boolean;
}

interface Run {
  readonly scene: Scene;
  t: number;
  last: number;
  raf: number;
  /** Time runs this fast (1 = normal; quick play runs the scenes faster). */
  readonly rate: number;
  held: boolean;
  released: boolean;
  readonly resolve: () => void;
}

let el: HTMLCanvasElement | null = null;
let ctx: CanvasRenderingContext2D | null = null;
let run: Run | null = null;
let dpr = 1;

/** The stage canvas, made on first use. */
export function stageCanvas(): HTMLCanvasElement {
  if (!el) {
    el = document.createElement('canvas');
    el.className = 'fx-stage';
    el.setAttribute('aria-hidden', 'true');
    document.body.append(el);
    ctx = el.getContext('2d');
  }
  return el;
}

/** True while a scene is running. */
export function active(): boolean {
  return run !== null;
}

/** 9bx.5 (5.3.0), 9bx.G.3 (5.3.1): true while the scene on the stage asks to be kept (the long opening). */
export function kept(): boolean {
  return run !== null && run.scene.keep?.() === true;
}

/** Sizes the canvas to the window (device pixel ratio capped at 2). */
function resize(): void {
  const c = stageCanvas();
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  c.width = Math.round(window.innerWidth * dpr);
  c.height = Math.round(window.innerHeight * dpr);
}

function drawAt(r: Run, t: number): void {
  if (!ctx || !el) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, el.width, el.height);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingQuality = 'high';
  r.scene.draw(ctx, t);
}

/**
 * Plays a scene from time `from`. Resolves when it has ended (naturally, skipped or finished).
 * A scene that is already running is finished first.
 */
export function play(scene: Scene, from = 0, rate = 1): Promise<void> {
  finish();
  resize();
  stageCanvas().classList.add('on');
  return new Promise((resolve) => {
    const r: Run = { scene, t: from, last: 0, raf: 0, rate, held: false, released: false, resolve };
    run = r;
    const frame = (ts: number): void => {
      if (run !== r) return;
      if (r.last) r.t += Math.min((ts - r.last) / 1000, 0.05) * r.rate;
      r.last = ts;
      const h = scene.hold;
      // 9bw.F: a held scene stays at its hold point until the pop-up it waits for has closed.
      if (h && !r.released && r.t >= h.at) {
        if (!h.until()) {
          if (!r.held) { r.held = true; h.onHold?.(); }
          r.t = h.at;
          drawAt(r, h.at);
          r.raf = requestAnimationFrame(frame);
          return;
        }
        r.released = true;
      }
      if (r.t >= scene.length) {
        drawAt(r, scene.length);
        finish();
        return;
      }
      drawAt(r, r.t);
      r.raf = requestAnimationFrame(frame);
    };
    r.raf = requestAnimationFrame(frame);
  });
}

/** Jumps a running scene forward to time t (a tap that skips the opening). Never goes back. */
export function seek(t: number): void {
  if (run && t > run.t) run.t = t;
}

/** Ends the running scene now: its end() runs, then the canvas is cleared and hidden. */
export function finish(): void {
  const r = run;
  if (!r) return;
  run = null;
  cancelAnimationFrame(r.raf);
  try {
    r.scene.end?.();
  } finally {
    if (ctx && el) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, el.width, el.height);
    }
    el?.classList.remove('on');
    r.resolve();
  }
}

/** Called once at start: a resize or a hidden page finishes the scene (9bw.A). */
export function initStage(): void {
  window.addEventListener('resize', () => {
    if (!run) return;
    if (run.scene.keep?.()) {
      // 9bx.G.3: a kept scene is sized again and drawn again in the same task, so no empty frame shows.
      resize();
      drawAt(run, run.t);
      return;
    }
    finish();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && run && !run.scene.keep?.()) finish();
  });
}
