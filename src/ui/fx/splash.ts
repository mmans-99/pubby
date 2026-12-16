/**
 * 9bw.C (5.0.0): the opening. The screen fades in from black, the cards fan out, a SLAP! burst scatters them, the
 * raised Pubby logo lands with three cards above it, then slides to the top of the menu as its buttons rise in.
 * Timings and drawing are the approved concept (design/animations/splash.src.html), ported in draw.ts.
 *
 * Rules (CODE.md 9bw.C):
 * - Every start, not when the app comes back from the background, and not on "Back to home".
 * - Opened by a join link (#lobby= or #room=): the short version, which only lands the word (LOGO to LOGO + 0.9 s),
 *   then fades for 200 ms into the joining screen.
 * - A tap after 0.3 s jumps to the slide; that tap does not press a menu button (clicks are swallowed while
 *   <html data-splash> is set).
 * - The logo lands on the real .logo-art rectangle, measured when the slide starts.
 * - The pictures and fonts are waited for at most 4000 ms. If they are not ready, there is no opening: the menu shows.
 * - Skipped under automated checks (navigator.webdriver) unless the address has ?splash=1.
 * - Reduced motion: no opening.
 * - 9bx (5.3.0, 5.3.1): the long opening always stops after a small rise at the slide and waits for "Tap to start",
   whether the music is on or off (9bx.G.1). The tap starts the slide from there, and the menu's music starts then
   (tapstart.ts holds the timing). While it waits the opening is kept: a resize lays it out again, a hidden page pauses it.
 */

import { theme as currentTheme } from '../theme.ts';
import { BLOCK_DY, drawWord } from './logo.ts';
import { BLOCK_H, BLOCK_W, back, comet, drawCard, io, mix, out, rnd, seg, slapBurst, star, TAU, type LogoSprite } from './draw.ts';
import { loadSprites, type StyleSprites } from './sprites.ts';
import { FX_STYLES } from './styles.ts';
import { finish, play, seek, stageCanvas, type Scene } from './stage.ts';
import { motionOn } from './ghost.ts';
import { unlockAudio } from '../../audio/engine.ts';
import { GATE, floatPx, gateOn, logoBottom, placeAt, wordsTop, type Place } from './tapstart.ts';

/** The opening's moments, in seconds (the concept's HIT, BOOM, LOGO, SLIDE, END). */
export const HIT = 1.0;
export const BOOM = 1.5;
export const LOGO = 1.92;
export const SLIDE = 2.78;
export const END = 3.8;
/** The short version (a join link): the word lands for this long, then a 200 ms fade. */
export const SHORT_LAND = 0.9;
export const SHORT_FADE = 0.2;

interface Dock {
  readonly x: number;
  readonly y: number;
  readonly s: number;
}

/** The ?splash=1 address turns the opening on under the automated checks. */
function skippedForChecks(): boolean {
  return navigator.webdriver === true && !new URLSearchParams(location.search).has('splash');
}

/** Waits at most ms, then resolves null. */
function within<T>(p: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([p, new Promise<null>((resolve) => setTimeout(() => resolve(null), ms))]);
}

/**
 * Plays the opening over the menu that is already drawn. `short` is the join-link version.
 * Resolves when the opening has ended (or was never shown).
 */
export interface SplashOpts {
  readonly short: boolean;
  /** 9bx.4: called when the player taps "Tap to start" (the menu's music starts with the slide). */
  readonly onGo?: () => void;
}

export async function startSplash(opts: SplashOpts): Promise<void> {
  if (!motionOn() || skippedForChecks()) return;
  const html = document.documentElement;
  const stage = stageCanvas();
  html.dataset['splash'] = '';
  stage.classList.add('fx-splash-bg');
  const theme = currentTheme();
  const sprites = await within(loadSprites(theme), 4000);
  if (!sprites || !sprites.cards || !sprites.logo) {
    endSplash(stage);
    return;
  }
  // The stage is on screen before the scene starts, so the first frame is never the menu.
  const scene = openingScene(sprites, opts.short, stage, opts.onGo);
  const from = opts.short ? LOGO : 0;
  // 5.2.0 (9bw.U.1): resolves when the opening has ended, so the menu's music starts then (main.ts).
  await play(scene, from);
}

/** Clears the splash: the menu's own pieces are back, in the same frame the stage is cleared. */
function endSplash(stage: HTMLCanvasElement): void {
  const html = document.documentElement;
  html.removeAttribute('data-splash');
  stage.classList.remove('fx-splash-bg');
  stage.style.opacity = '';
  for (const e of homeItems()) {
    e.style.opacity = '';
    e.style.transform = '';
  }
}

/** The menu's buttons and text after the logo (the concept's btns), read each frame: a redraw may replace them. */
function homeItems(): HTMLElement[] {
  const home = document.querySelector<HTMLElement>('main.home');
  if (!home) return [];
  // The Settings and Quick rules buttons (top corner) rise with the menu too (user, 2026-12-15: they showed throughout).
  const corner = [...document.querySelectorAll<HTMLElement>('#app > .sound-btn, #app > .rules-btn')];
  return [...home.querySelectorAll<HTMLElement>(':scope>.stack>*, :scope>button, :scope>.home-tools, :scope>p'), ...corner];
}

/** Where the logo lands: the real .logo-art rectangle (or the middle of the screen for a join link). */
function dockFor(W: number, H: number, s0: number): Dock {
  const art = document.querySelector<HTMLElement>('main.home .logo-art');
  const r = art?.getBoundingClientRect();
  if (!r || !r.width || !r.height) return { x: W / 2, y: H / 2, s: s0 };
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, s: Math.min(r.width / BLOCK_W, r.height / BLOCK_H) };
}

/**
 * 9bx.F.5: the lowest painted row of the logo sprite, in block units from its centre (measured once: the sprite has
 * an empty margin at its foot, so the half height is too low). Falls back to half the height.
 */
function paintedBottom(L: LogoSprite): number {
  const c = L.c;
  const g = c.getContext('2d');
  if (!g || !c.width || !c.height) return L.h / 2;
  const data = g.getImageData(0, 0, c.width, c.height).data;
  for (let y = c.height - 1; y >= 0; y--) {
    for (let x = 0; x < c.width; x++) {
      if (data[(y * c.width + x) * 4 + 3]! > 8) return ((y + 1) / c.height) * L.h - L.h / 2;
    }
  }
  return L.h / 2;
}

function openingScene(S: StyleSprites, short: boolean, stage: HTMLCanvasElement, onGo?: () => void): Scene {
  const style = FX_STYLES[S.theme];
  const cards = S.cards!;
  const logo = S.logo!;
  const baseLength = short ? LOGO + SHORT_LAND + SHORT_FADE : END;
  const tmp = document.createElement('canvas');
  let clock = 0;
  let dock: Dock | null = null;
  /** 9bx.G.1: whether the opening waits for "Tap to start". Decided at the first frame at or after the slide. */
  let gate: boolean | null = null;
  let earlyTap = false;
  let tapped = false;
  /** 9bx.2: the float frozen at the tap (null while the logo waits). */
  let tapFloat: number | null = null;
  /** performance.now() when the wait began (null before it began). */
  let holdStart: number | null = null;
  let hold: Scene['hold'];
  let words: HTMLButtonElement | null = null;
  let wordsText: HTMLElement | null = null;
  let wordsReady = false;
  /** 9bx.F.4: the seconds the logo has waited, frozen at the tap (the sparks run on through the wait). */
  let tapHold = 0;
  /** 9bx.F.5: the lowest painted row of the word, in block units from the logo's centre. */
  const wordBottom = paintedBottom(logo);

  /** Seconds the logo has waited. The scene's own time stands still while it waits, so this runs on a clock of its own. */
  const holdFor = (): number => (holdStart === null ? 0 : (performance.now() - holdStart) / 1000);

  const onDown = (): void => {
    // A tap after 0.3 s jumps to the slide (the concept's rule); the scene then runs on from there. Such a tap also
    // unlocks the sound, so no "Tap to start" follows it (9bx.G.1).
    if (clock > 0.3 && clock < SLIDE) {
      earlyTap = true;
      seek(short ? baseLength : SLIDE);
    }
  };
  // Clicks are swallowed while the opening plays, so the tap that skips it does not press a menu button.
  // The "Tap to start" button is the one click that goes through (its own handler starts the slide).
  const swallow = (e: Event): void => {
    if ((e.target as Element | null)?.closest?.('.splash-tap')) return;
    if (document.documentElement.hasAttribute('data-splash')) {
      e.stopPropagation();
      e.preventDefault();
    }
  };
  document.addEventListener('click', swallow, true);
  window.addEventListener('pointerdown', onDown, true);

  const tidy = (): void => {
    document.removeEventListener('click', swallow, true);
    window.removeEventListener('pointerdown', onDown, true);
    words?.remove();
    words = null;
    wordsText = null;
  };

  /** 9bx.4: the tap. The float is frozen, the sound is unlocked, and the menu's music starts with the slide. */
  const tap = (): void => {
    if (tapped || gate !== true) return;
    tapped = true;
    tapHold = holdFor();
    tapFloat = floatPx(tapHold);
    unlockAudio();
    document.documentElement.dataset['splash'] = 'go';
    onGo?.();
    const b = words;
    const text = wordsText;
    words = null;
    wordsText = null;
    if (b && text) {
      // 9bx.F.2: fade from the opacity the words have at this moment, to 0 in 160 ms.
      const cur = getComputedStyle(text).opacity;
      text.classList.remove('ready');
      text.style.animation = 'none';
      text.style.opacity = cur;
      text.animate([{ opacity: cur }, { opacity: 0 }], { duration: 160, easing: 'ease-in', fill: 'forwards' });
      b.classList.add('gone');
      window.setTimeout(() => b.remove(), 160);
    }
  };

  /** 9bx.3: "Tap to start" is a real button over the whole screen, so a tap anywhere counts. */
  const mountWords = (): void => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tap-start splash-tap no-tap-sfx';
    const text = document.createElement('span');
    text.className = 'splash-tap-text';
    const pulse = document.createElement('span');
    pulse.className = 'splash-tap-pulse';
    pulse.textContent = 'Tap to start';
    text.append(pulse);
    b.append(text);
    b.addEventListener('click', tap);
    document.body.append(b);
    words = b;
    wordsText = text;
    // Focus without a ring: the ring shows only once a key is used (the .keyed class, styles.css).
    b.addEventListener('keydown', () => b.classList.add('keyed'));
    b.focus({ preventScroll: true });
  };

  /** 9bx.G.1: decided once, at the first frame at or after the slide. */
  const decide = (): void => {
    gate = gateOn({ short, motion: true, tappedEarly: earlyTap });
    if (!gate) return;
    hold = { at: SLIDE + GATE, until: () => tapped, onHold: () => { holdStart = performance.now(); } };
    mountWords();
  };

  /** 9bx.3: "Tap to start" under the drawn logo, laid out again every frame while it waits (a resize moves both). */
  const layoutWords = (H: number, lift: number, s0: number): void => {
    const text = wordsText;
    if (!text) return;
    text.style.top = `${wordsTop(logoBottom(H, lift, s0, wordBottom), text.offsetHeight, H)}px`;
  };

  /** The glow behind the cards (the concept's bg glow); the page's own colours come from the stage's CSS background. */
  const glow = (g: CanvasRenderingContext2D, t: number, W: number, H: number): void => {
    const a = 1 - seg(t, SLIDE, END - 0.2);
    if (a <= 0) return;
    const q = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * 0.55);
    q.addColorStop(0, `rgba(${style.glow},${0.5 * a})`);
    q.addColorStop(1, `rgba(${style.glow},0)`);
    g.fillStyle = q;
    g.fillRect(0, 0, W, H);
  };

  /** The logo at its landing: the cards sail in over it, and the word drops in and shines (the concept's logo(t)). */
  const logoAt = (g: CanvasRenderingContext2D, t: number, real: number, W: number, H: number, u: number, far: number, d: Dock, place: Place): void => {
    const p = seg(t, LOGO, LOGO + 0.4);
    if (!p) return;
    const k = place.k;
    const s0 = u * 1.04;
    g.save();
    g.translate(mix(W / 2, d.x, k), mix(H / 2 + place.lift, d.y, k));
    g.scale(mix(s0, d.s, k), mix(s0, d.s, k));
    // The box's centring applies only as the logo docks, so the landing in the middle stays as in the concept.
    g.translate(0, BLOCK_DY * k);
    const land = (key: 'A' | 'J' | 'K', x: number, y: number, r: number, dl: number, fx: number, fy: number, spin: number): void => {
      const q = seg(t, dl, dl + 0.42);
      if (!q) return;
      const e = out(q);
      const b = back(q, 1.2);
      const far2 = far * 1.05;
      drawCard(g, cards[key], mix(fx * far2, x, e), mix(fy * far2, y, b), mix(spin, r, e), mix(1.15, 0.74, e));
    };
    const tilt = Math.sin(seg(t, SLIDE, SLIDE + 0.75) * Math.PI) * 0.05;
    land('A', -56, -31, -0.24 - tilt, 2.14, -1, -0.35, -5);
    land('J', 56, -31, 0.24 + tilt, 2.22, 1, -0.35, 5);
    land('K', 0, -41, 0, 2.3, 0.1, -1.1, 3.6);
    const word = mix(0.1, 1, back(p, 2));
    drawWord(g, logo, word, seg(t, LOGO, LOGO + 0.1));
    // The shine that sweeps across the word.
    // The shine runs on the real clock: it ends during the rise, so it never freezes half-way while the logo waits.
    const w = seg(real, 2.36, 2.82);
    if (w > 0 && w < 1) {
      tmp.width = logo.w * 2;
      tmp.height = logo.h * 2;
      const x = tmp.getContext('2d')!;
      x.drawImage(logo.f, 0, 0, tmp.width, tmp.height);
      x.globalCompositeOperation = 'source-in';
      const X = mix(20, logo.w * 2 - 20, w);
      const f = x.createLinearGradient(X - 60, 0, X + 60, 40);
      f.addColorStop(0, 'rgba(255,255,255,0)');
      f.addColorStop(0.5, 'rgba(255,255,255,.95)');
      f.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = f;
      x.fillRect(0, 0, tmp.width, tmp.height);
      g.drawImage(tmp, -logo.w / 2, -logo.h / 2, logo.w, logo.h);
    }
    g.restore();
  };

  /** The menu's buttons rise in after the slide, 60 ms apart (the concept's btns loop). */
  const homeFrame = (t: number): void => {
    homeItems().forEach((b, i) => {
      const q = seg(t, SLIDE + 0.4 + i * 0.06, SLIDE + 0.75 + i * 0.06);
      b.style.opacity = String(seg(q, 0, 0.7));
      b.style.transform = q < 1 ? `translateY(${(1 - back(q, 1.3)) * 70}px)` : '';
    });
  };

  /** The whole opening at time t (the concept's draw(t)). */
  const frame = (g: CanvasRenderingContext2D, t: number, real: number, place: Place, spark: number): void => {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const u = Math.min(W / 360, H / 400, 2.2);
    const far = Math.hypot(W, H) / 2 / u + 110;
    glow(g, t, W, H);
    homeFrame(t);
    let k = t >= HIT ? Math.exp(-(t - HIT) * 11) : 0;
    if (t >= BOOM) k += 0.6 * Math.exp(-(t - BOOM) * 12);
    if (t > LOGO) k = 0;
    g.save();
    g.translate(W / 2 + Math.sin(t * 95) * 9 * k * u, H / 2 + Math.cos(t * 83) * 11 * k * u);
    g.scale(u * (1 + 0.03 * k), u * (1 + 0.03 * k));
    const ft = seg(t, BOOM, BOOM + 0.75);
    const fly = out(ft);
    if (t >= BOOM && ft < 1) {
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * TAU + 0.22 + (rnd(i) - 0.5) * 0.3;
        const d = mix(20, far, ft ** 0.75) * (0.85 + 0.3 * rnd(i + 4));
        const f = Math.cos(rnd(i + 21) * 3 + ft * (4 + 5 * rnd(i + 8)));
        drawCard(g, cards.B, Math.cos(a) * d, Math.sin(a) * d, a + ft * (rnd(i + 2) - 0.5) * 9, mix(0.55, 0.95, ft), 1, Math.max(Math.abs(f), 0.08));
      }
    }
    const c = style.comet;
    if (t >= BOOM && t < BOOM + 0.6) {
      const p = seg(t, BOOM, BOOM + 0.6);
      g.lineCap = 'round';
      for (let i = 0; i < 30; i++) {
        const a = (i / 30) * TAU + rnd(i) * 0.2;
        const d = mix(50, far * 0.95, out(p)) * (0.6 + 0.5 * rnd(i + 1));
        const l = mix(46, 6, p);
        g.strokeStyle = i % 2 ? `rgba(${c},${1 - p})` : `rgba(251,246,233,${0.8 * (1 - p)})`;
        g.lineWidth = 2.4 * (1 - p) + 0.4;
        g.beginPath();
        g.moveTo(Math.cos(a) * d, Math.sin(a) * d);
        g.lineTo(Math.cos(a) * (d + l), Math.sin(a) * (d + l));
        g.stroke();
      }
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU + 0.5;
        const d = mix(40, 230 + 90 * rnd(i), out(p));
        star(g, Math.cos(a) * d, Math.sin(a) * d, 11, 5, p * 7 + i);
        g.globalAlpha = 1 - p * p;
        g.fillStyle = `rgb(${c})`;
        g.fill();
        g.lineWidth = 2;
        g.strokeStyle = '#1d1d1b';
        g.stroke();
        g.globalAlpha = 1;
      }
      g.lineCap = 'butt';
    }
    const o = seg(t, 0.12, 0.52);
    const f = back(o, 2.1);
    const s = mix(0.45, 1, back(o, 1.5));
    const al = seg(t, 0.1, 0.2);
    const sq = t >= HIT ? Math.exp(-(t - HIT) * 9) : 0;
    const br = Math.sin(t * 5) * 0.012;
    if (ft < 1) {
      const v = far * fly * 1.1;
      drawCard(g, cards.A, -70 * f - v * 0.95, 10 * f + v * 0.12, -0.25 * f - sq * 0.14 - fly * 4 + br, s, al);
      drawCard(g, cards.J, 70 * f + v * 0.95, 10 * f + v * 0.16, 0.25 * f + sq * 0.14 + fly * 4 - br, s, al);
      drawCard(g, cards.K, 0, -6 * f - v * 1.05, fly * 3, s * (1 - 0.05 * sq), al);
    }
    const q = seg(t, 0.75, HIT);
    if (q > 0 && ft < 1) {
      const e = q ** 2.6;
      const at = (z: number, a: number): void =>
        drawCard(g, cards.C, mix(34, 2, z), mix(-far - 20, 4, z), mix(0.55, 0.07, z), mix(1.75, 1.04, z) * (1 + 0.06 * sq), a);
      if (q < 1) for (let i = 4; i > 0; i--) at(Math.max(0, e - i * 0.045), 0.13);
      if (!ft) at(e, 1);
      else drawCard(g, cards.C, 2 + far * 0.2 * fly, 4 + far * 1.2 * fly, 0.07 - fly * 5, 1.04);
    }
    const r = seg(t, HIT, HIT + 0.4);
    if (r > 0 && r < 1) {
      g.strokeStyle = `rgba(251,246,233,${0.7 * (1 - r)})`;
      g.lineWidth = 10 * (1 - r);
      g.beginPath();
      g.arc(0, 0, mix(40, 240, out(r)), 0, TAU);
      g.stroke();
    }
    slapBurst(g, t, style.slap, HIT, BOOM);
    comet(g, spark, style.comet);
    g.restore();
    // The landing spot is read every frame from the slide on (the concept's dock, 9bx.G.3); a join link has no menu
    // logo, so its word stays in the middle until then.
    logoAt(g, t, real, W, H, u, far, dock ?? { x: W / 2, y: H / 2, s: u * 1.04 }, place);
    const fl = t >= HIT ? 0.35 * (1 - seg(t, HIT, HIT + 0.09)) : 0;
    if (fl > 0) {
      g.fillStyle = `rgba(255,250,220,${fl})`;
      g.fillRect(0, 0, W, H);
    }
    const dk = 1 - seg(t, 0, 0.4);
    if (dk > 0) {
      g.fillStyle = `rgba(0,0,0,${dk})`;
      g.fillRect(0, 0, W, H);
    }
    if (short) stage.style.opacity = String(1 - seg(t, LOGO + SHORT_LAND, baseLength));
  };

  return {
    get length() {
      return gate === true ? baseLength + GATE : baseLength;
    },
    get hold() {
      return hold;
    },
    // 9bx.G.3: the long opening is kept from its first frame to its end (a resize or a hidden page does not end it).
    keep: () => !short,
    draw(g, t) {
      clock = t;
      if (gate === null && t >= SLIDE) decide();
      const W = window.innerWidth;
      const H = window.innerHeight;
      const u = Math.min(W / 360, H / 400, 2.2);
      const place = placeAt(t, { slide: SLIDE, gate: gate === true, u, hold: holdFor(), tapFloat });
      const waiting = gate === true && !tapped;
      if (waiting && !wordsReady && t >= SLIDE + GATE) {
        wordsText?.classList.add('ready');
        wordsReady = true;
      }
      // 9bx.G.3: the landing spot is read every frame from the slide on, so a resize lands the logo on the real place.
      if (place.tau >= SLIDE) dock = dockFor(W, H, u * 1.04);
      if (waiting) layoutWords(H, place.lift, u * 1.04);
      // 9bx.F.4: the sparks run on through the wait (the logo's time stands still, the sparks' does not).
      const waited = gate === true ? (tapped ? tapHold : holdFor()) : 0;
      frame(g, place.tau, t, place, t + waited);
    },
    end() {
      tidy();
      endSplash(stage);
    },
  };
}

/** Stops an opening that is running (a test, or a page being left). */
export function stopSplash(): void {
  finish();
}
