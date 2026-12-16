/**
 * 9bw.K (5.0.0): menu pages, sheets and tabs. Ported from design/animations/menus.js (timings and easings as
 * written there).
 *
 * 1. Page changes: when the screen changes between menu screens, a copy of the old page slides out (130 ms) and
 *    the new page's parts deal in (240 ms; 110 ms after the copy starts, 20 ms apart, the tenth and later together).
 *    Back goes the other way. A redraw during the change re-attaches it at the right time; it never restarts.
 * 2. Sheets (Settings, Quick rules, the exit question, the CSV sheet): rise with a small spring (320 ms) and slide
 *    down on close (190 ms, from a copy). In-game pop-ups are not touched.
 * 3. Highlights: the filled choice in a segmented control, the results tabs and the chip rows slides to the new choice (240 ms).
 *    Results tabs slide their content 46 px in the direction of the tab.
 * 4. A profile or past game opened: its details drop in (230 ms).
 * 5. Reduced motion: none of it.
 *
 * paint() calls beforePaint() before the page is replaced and afterPaint() after, so the old page is still there
 * to copy and the new one to animate.
 */

import { theme as currentTheme, type Theme } from '../theme.ts';
import { existingLogoArt } from './logo.ts';
import { an, BK, copyOf, EI, EO, ghost, keyOf, motionOn, quiet } from './ghost.ts';
import { coverOld, covering } from './cover.ts';
import { restyle } from './restyle.ts';

/** The sheets that rise and slide (their data-layer keys, layer.ts). */
const SHEETS = ['sound', 'rules', 'exit', 'csv'] as const;
/** The choice rows whose highlight slides. */
const GROUPS = '.seg,.results-tabs,.style-choices,.chips';

interface Cur {
  readonly key: string;
  readonly dir: number;
  readonly start: number;
}

/** The position of one choice group before the redraw: which button is on, and where. */
export interface Pill {
  readonly i: number;
  readonly n: number;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

/** What beforePaint() saw, for afterPaint(). */
export interface PageFx {
  /** Animate at all: motion on, not the first paint, and a page was on screen. */
  readonly go: boolean;
  readonly old: HTMLElement | null;
  readonly ok: string;
  readonly nk: string;
  readonly next: HTMLElement | null;
  /** -1 or 1 for a page change, 0 for none. */
  readonly dir: number;
  /** Deep copies of the old look's nodes, when the table style changed (9bw.L). Kept nodes keep checked and value (9bw.U.2). */
  readonly html: readonly Node[] | null;
  readonly oldTheme: Theme | null;
  readonly sc: number;
  readonly was: readonly (Pill | null)[];
  readonly sheets: Readonly<Record<string, HTMLElement>>;
  readonly theme: Theme;
}

let cur: Cur | null = null;
let first = true;
let lastTheme: Theme | null = null;
let openName = '';

/** The page's own pop-up keys: every data-layer element in the app root. */
function layers(root: HTMLElement): Record<string, HTMLElement> {
  const out: Record<string, HTMLElement> = {};
  root.querySelectorAll<HTMLElement>('[data-layer]').forEach((e) => {
    out[e.dataset['layer'] ?? ''] = e;
  });
  return out;
}

/** Called in paint() before the page is replaced. Starts the page change and the cover if they are needed. */
export function beforePaint(root: HTMLElement, parts: readonly (Element | null)[]): PageFx {
  const theme = currentTheme();
  const old = root.querySelector<HTMLElement>(':scope>main');
  const next = (parts.find((p) => p instanceof HTMLElement && p.matches('main')) as HTMLElement | undefined) ?? null;
  const ok = keyOf(old);
  const nk = keyOf(next);
  const sheetEl = root.querySelector<HTMLElement>('.overlay .sheet');
  const base = {
    old,
    ok,
    nk,
    next,
    sc: sheetEl?.scrollTop ?? 0,
    sheets: layers(root),
    theme,
  };
  const go = motionOn() && !first && old !== null;
  if (!go || !old) return { ...base, go: false, dir: 0, html: null, oldTheme: null, was: [] };
  const was = snapPills(root);
  let dir = 0;
  let html: readonly Node[] | null = null;
  let oldTheme: Theme | null = null;
  if (lastTheme !== null && theme !== lastTheme) {
    // The table style changed: the old look is kept for the style wipe (9bw.L).
    html = Array.from(root.childNodes, (n) => n.cloneNode(true));
    oldTheme = lastTheme;
  }
  if (ok !== nk && nk) {
    const toGame = nk === 'game';
    const fromGame = ok === 'game';
    if (toGame || fromGame) {
      // The card sweep (9bw.M): a game starts or ends. A start that already covers the screen does not cover twice.
      if (!covering()) coverOld(old);
    } else {
      dir = nk === 'home' ? -1 : 1;
      leave(old, dir);
    }
  }
  return { ...base, go: true, dir, html, oldTheme, was };
}

/** Called in paint() after the page has been replaced. */
export function afterPaint(root: HTMLElement, fx: PageFx): void {
  if (fx.go && fx.next) {
    const now = performance.now();
    if (fx.dir) {
      cur = { key: fx.nk, dir: fx.dir, start: now };
      enter(fx.next, fx.dir, 0);
    } else if (fx.ok !== fx.nk) {
      cur = null;
    } else if (cur && cur.key === fx.nk && now - cur.start < 650) {
      // A redraw during the change: it carries on from where it was.
      enter(fx.next, cur.dir, now - cur.start);
    }
    if (fx.html !== null && fx.oldTheme !== null) {
      restyle(fx.html, fx.oldTheme, existingLogoArt(fx.oldTheme), fx.sc);
    } else if (fx.ok === fx.nk) {
      slidePills(root, fx.was);
    }
    const shown = layers(root);
    for (const k of SHEETS) {
      if (shown[k] && !fx.sheets[k]) sheetIn(shown[k]!);
      if (!shown[k] && fx.sheets[k]) sheetOut(fx.sheets[k]!, fx.sc);
    }
    const open = root.querySelector<HTMLElement>('.profile.open,.record.open');
    const name = open?.querySelector('.name')?.textContent ?? '';
    if (open && name !== openName && open.lastElementChild) {
      an(open.lastElementChild, [{ opacity: 0, transform: 'translateY(-14px)' }, { opacity: 1, transform: 'none' }], 230);
    }
    openName = name;
  }
  lastTheme = fx.theme;
  first = false;
}

/** The parts of a menu page that deal in: the logo, then the stack and the buttons (home), or the page's children. */
function homeParts(m: HTMLElement): HTMLElement[] {
  const logo = m.querySelector<HTMLElement>('.logo');
  const rest = [...m.querySelectorAll<HTMLElement>(':scope>.stack>*, :scope>button, :scope>.home-tools, :scope>p')];
  return [...(logo ? [logo] : []), ...rest];
}

function kids(m: HTMLElement): HTMLElement[] {
  return [...m.children].filter((e): e is HTMLElement => e instanceof HTMLElement && getComputedStyle(e).display !== 'none');
}

/** The old page slides out in a copy (130 ms). Home lets its logo fall away first. */
function leave(old: HTMLElement, dir: number): void {
  const g = ghost(true);
  const c = copyOf(old, g);
  const home = keyOf(old) === 'home';
  const items = home ? homeParts(c) : [c];
  items.forEach((e, i) => {
    const logo = e.classList.contains('logo');
    const end: Keyframe = logo
      ? { opacity: 0, transform: 'translateY(-60px) scale(.8)' }
      : { opacity: 0, transform: `translate(${-dir * (home ? 120 : 70)}px,0) rotate(${home ? -dir * 3 : 0}deg)` };
    an(e, [{ opacity: 1, transform: 'none' }, end], 130, { delay: home && !logo ? i * 7 : 0, easing: EI, fill: 'both' });
  });
  setTimeout(() => g.remove(), 200);
}

/** The new page's parts deal in. `at` (ms) picks up a change that a redraw interrupted. */
function enter(m: HTMLElement, dir: number, at: number): void {
  const home = keyOf(m) === 'home';
  const items = home ? homeParts(m) : kids(m);
  items.forEach((e, i) => {
    const delay = 110 + Math.min(i, 9) * 20;
    const logo = e.classList.contains('logo');
    const kf: Keyframe[] = logo
      ? [{ opacity: 0, transform: 'translateY(-46px) scale(.86)' }, { opacity: 1, transform: 'none' }]
      : home
        ? [{ opacity: 0, transform: `translate(${dir * 70}px,10px) rotate(-2deg)` }, { opacity: 1, transform: 'none' }]
        : [{ opacity: 0, transform: `translate(${dir * 54}px,14px) rotate(${dir * 1.2}deg)` }, { opacity: 1, transform: 'none' }];
    const a = an(e, kf, logo ? 320 : 240, { delay, easing: logo ? BK : EO });
    if (at) a.currentTime = at;
  });
}

/** A sheet rises from the bottom with a small spring; its rows follow (240 ms, 26 ms apart). */
function sheetIn(o: HTMLElement): void {
  an(o, [{ backgroundColor: 'rgba(0,0,0,0)' }, {}], 200);
  const s = o.querySelector<HTMLElement>('.sheet') ?? (o.firstElementChild as HTMLElement | null);
  if (!s) return;
  an(s, [{ transform: 'translateY(100%)' }, { transform: 'none' }], 320, { easing: 'cubic-bezier(.2,1.12,.35,1)' });
  [...s.children].slice(1, 9).forEach((e, i) => {
    an(e, [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], 240, { delay: 90 + i * 26 });
  });
}

/** A sheet slides down from a copy (the real one is gone already, 190 ms). */
function sheetOut(o: HTMLElement, top: number): void {
  const g = ghost();
  // The sheet is already off the page, so it is cloned as it was (copyOf would measure it at zero size).
  const c = o.cloneNode(true) as HTMLElement;
  quiet(c);
  c.classList.add('seen');
  g.append(c);
  const s = c.querySelector<HTMLElement>('.sheet') ?? (c.firstElementChild as HTMLElement | null);
  if (s && top) s.scrollTop = top;
  an(c, [{}, { backgroundColor: 'rgba(0,0,0,0)' }], 190, { fill: 'both' });
  if (s) an(s, [{ transform: 'none' }, { transform: 'translateY(105%)' }], 190, { easing: EI, fill: 'both' });
  setTimeout(() => g.remove(), 200);
}

/** Where the chosen button of each group is, before the redraw. */
function snapPills(r: HTMLElement): (Pill | null)[] {
  return [...r.querySelectorAll<HTMLElement>(GROUPS)].map((g) => {
    const on = [...g.children].filter((e) => e.matches('button.on'));
    if (on.length !== 1) return null;
    const b = on[0]!;
    const q = g.getBoundingClientRect();
    const z = b.getBoundingClientRect();
    return { i: [...g.children].indexOf(b), n: g.children.length, x: z.left - q.left, y: z.top - q.top, w: z.width, h: z.height };
  });
}

/** The highlight slides from the old choice to the new one (240 ms); results tabs also slide their content. */
function slidePills(r: HTMLElement, was: readonly (Pill | null)[]): void {
  [...r.querySelectorAll<HTMLElement>(GROUPS)].forEach((g, k) => {
    const o = was[k];
    const on = [...g.children].filter((e) => e.matches('button.on'));
    if (!o || on.length !== 1 || g.children.length !== o.n) return;
    const b = on[0]!;
    const i = [...g.children].indexOf(b);
    if (i === o.i) return;
    const q = g.getBoundingClientRect();
    const z = b.getBoundingClientRect();
    const cs = getComputedStyle(b);
    const p = document.createElement('span');
    p.className = 'fxpill';
    p.style.cssText = `left:${z.left - q.left}px;top:${z.top - q.top}px;width:${z.width}px;height:${z.height}px;background:${cs.backgroundColor};border-radius:${cs.borderRadius};box-shadow:${cs.boxShadow}`;
    g.classList.add('fxmv');
    g.prepend(p);
    const x = o.x - (z.left - q.left);
    const y = o.y - (z.top - q.top);
    an(p, [
      { transform: `translate(${x}px,${y}px)`, width: o.w + 'px', height: o.h + 'px' },
      { transform: 'none', width: z.width + 'px', height: z.height + 'px' },
    ], 240, { easing: 'cubic-bezier(.3,1.2,.4,1)' }).onfinish = () => {
      p.remove();
      g.classList.remove('fxmv');
    };
    if (g.matches('.results-tabs')) {
      const d = i > o.i ? 1 : -1;
      let n = g.nextElementSibling as HTMLElement | null;
      while (n) {
        an(n, [{ opacity: 0, transform: `translateX(${d * 46}px)` }, { opacity: 1, transform: 'none' }], 240);
        n = n.nextElementSibling as HTMLElement | null;
      }
    }
  });
}

/** For tests: forget what was shown (a fresh start). */
export function resetPages(): void {
  cur = null;
  first = true;
  lastTheme = null;
  openName = '';
}
