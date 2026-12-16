/**
 * 9bw (5.0.0): helpers shared by the menu transitions, the card sweep and the deal.
 *
 * Anything that outlives a redraw sits in a fixed layer on <body> ("ghost" layers, class .fxg) with
 * pointer-events: none, so a new screen can be tapped at once. The animations use the elements' own animate()
 * on transform and opacity only (never layout, never clip-path), so they stay smooth on a phone.
 */

export const EO = 'cubic-bezier(.2,.8,.25,1)';
export const BK = 'cubic-bezier(.3,1.45,.5,1)';
export const EI = 'cubic-bezier(.5,0,.8,.4)';

/** True unless the player asked for less motion (prefers-reduced-motion): then no transition plays (9bw.K.5). */
export function motionOn(): boolean {
  if (typeof matchMedia !== 'function') return true;
  return !matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** One running animation per element, with the menu's easing. It can be picked up again after a redraw (at a time). */
export function an(el: Element, kf: Keyframe[], ms: number, o: KeyframeAnimationOptions = {}): Animation {
  return el.animate(kf, { duration: ms, easing: EO, fill: 'backwards', ...o });
}

/** A fixed layer on the body: over the page (z 60), or under it (low). */
export function ghost(low = false, z?: number): HTMLDivElement {
  const g = document.createElement('div');
  g.className = 'fxg' + (low ? ' low' : '');
  g.setAttribute('aria-hidden', 'true');
  if (z !== undefined) g.style.zIndex = String(z);
  document.body.append(g);
  return g;
}

/** Resolves after n animation frames. */
export function frames(n: number): Promise<void> {
  return new Promise((resolve) => {
    const f = (): void => {
      if (n-- > 0) requestAnimationFrame(f);
      else resolve();
    };
    f();
  });
}

/**
 * The page a <main> shows, for telling one screen from another: 'home', 'bye', 'game', or 'page:<title>'.
 * (The concept's keyOf.)
 */
export function keyOf(m: Element | null | undefined): string {
  if (!m) return '';
  if (m.classList.contains('home')) return 'home';
  if (m.classList.contains('bye')) return 'bye';
  if (/\bgame\b/.test(m.className)) return 'game';
  return 'page:' + (m.querySelector('.top-bar h1')?.textContent ?? '');
}

/** A copy of a page in the ghost layer, in the same place (ids removed, hidden from the reader). */
export function copyOf(m: HTMLElement, g: HTMLElement): HTMLElement {
  // A copy of the screen is a div, so the page keeps exactly one <main> (the real screen).
  let c: HTMLElement;
  if (m.tagName === 'MAIN') {
    c = document.createElement('div');
    c.className = m.className;
    c.append(...Array.from(m.childNodes, (n) => n.cloneNode(true)));
  } else {
    c = m.cloneNode(true) as HTMLElement;
  }
  const r = m.getBoundingClientRect();
  c.style.cssText += `;top:${r.top}px;min-height:0;height:${r.height}px;max-width:none;margin:0;left:${r.left}px;width:${r.width}px;right:auto`;
  quiet(c);
  g.append(c);
  return c;
}

/**
 * Makes a copy look-only: no ids, labels, fields or buttons that a reader or a test could find, and inert.
 * The copy is for looking at during a motion (9bw.K, L, M). Checkboxes and sliders stay real inputs with their state
 * (9bw.U.2), so the switches and bars do not vanish during a style change; they are inert and take no focus.
 */
export function quiet(c: HTMLElement): void {
  c.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id'));
  c.querySelectorAll('[aria-label], [for]').forEach((e) => { e.removeAttribute('aria-label'); e.removeAttribute('for'); });
  c.querySelectorAll('label').forEach((e) => { const d = document.createElement('span'); d.className = e.className; d.append(...e.childNodes); e.replaceWith(d); });
  c.querySelectorAll('input[type=checkbox], input[type=range]').forEach((e) => { e.setAttribute('tabindex', '-1'); });
  c.querySelectorAll('input:not([type=checkbox]):not([type=range]), textarea, select').forEach((e) => { const d = document.createElement('span'); d.className = e.className; e.replaceWith(d); });
  c.querySelectorAll('button, a').forEach((e) => { e.setAttribute('tabindex', '-1'); e.removeAttribute('aria-label'); });
  c.setAttribute('aria-hidden', 'true');
  c.inert = true;
}
