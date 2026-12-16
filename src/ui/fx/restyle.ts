/**
 * 9bw.L (5.0.0): the style wipe. When the table style changes (Settings › Table style), a copy of the old look
 * is swept away by a strip of the new style's card backs. The strip starts and ends fully off the screen and
 * speeds up as it leaves (600 ms, the concept's easing); there is no fade at the end (user, 2026-12-15).
 *
 * The old look sits in a window that slides right while its content stays still (not clip-path). The copy is
 * put up before the new look is painted (paint() calls this straight after it), so the new look never shows alone.
 * The copy is given the old style's values through data-theme-preview, the same way the style swatches are drawn.
 */

import type { Theme } from '../theme.ts';
import { an, frames, ghost, quiet } from './ghost.ts';

const MS = 600;
const EASE: KeyframeAnimationOptions = { easing: 'cubic-bezier(.42,0,.75,.72)', fill: 'both' };

/**
 * Sweeps the old look (its nodes, the old style, its logo picture and the sheet's scroll place) off the screen.
 * The nodes are deep copies made before the redraw (pages.ts), so a switch, a slider and a field keep their values (9bw.U.2).
 */
export function restyle(nodes: readonly Node[], oldTheme: Theme, oldLogo: HTMLCanvasElement | null, sc: number): void {
  const W = window.innerWidth;
  const H = window.innerHeight;
  const w = Math.max(110, Math.min(W, H) * 0.3);
  const h = w * 1.4;
  const sw = w * 1.5;
  const n = Math.ceil(H / (h * 0.55)) + 2;

  // The old look, as a copy with the old style's colours.
  const g = ghost(false, 70);
  g.setAttribute('data-theme-preview', oldTheme);
  const d = document.createElement('div');
  d.style.cssText = 'position:absolute;inset:0;background:var(--t-bg-art),var(--t-bg);color:var(--t-text)';
  d.replaceChildren(...nodes);
  quiet(d);
  d.querySelectorAll('.overlay,.sheet').forEach((e) => e.classList.add('seen'));
  // A canvas copy comes back blank: the old logo's picture is drawn into it again.
  d.querySelectorAll<HTMLCanvasElement>('canvas.logo-art').forEach((c) => {
    if (!oldLogo) return;
    c.width = oldLogo.width;
    c.height = oldLogo.height;
    c.getContext('2d')?.drawImage(oldLogo, 0, 0);
  });
  // The old look sits in a window that slides right while its content stays still.
  const win = document.createElement('div');
  win.style.cssText = `position:absolute;top:0;bottom:0;left:0;width:${W + sw + 140}px;overflow:hidden;will-change:transform`;
  d.style.right = 'auto';
  d.style.width = W + 'px';
  d.querySelectorAll<HTMLElement>('.overlay').forEach((e) => {
    e.style.position = 'absolute';
  });
  d.style.willChange = 'transform';
  win.append(d);
  g.append(win);
  const sheet = d.querySelector<HTMLElement>('.sheet');
  if (sheet) sheet.scrollTop = sc;

  // The new style's cards: one strip of card backs, off the left edge to begin with.
  const c = ghost(false, 71);
  const st = document.createElement('div');
  st.style.cssText = `position:absolute;top:0;left:0;width:${sw}px;height:100%;will-change:transform;transform:translateX(${-sw - 60}px)`;
  c.append(st);
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 2; k++) {
      const e = document.createElement('div');
      e.className = 'fxcard';
      e.style.cssText = `--w:${w}px;left:${k * w * 0.42 + (i % 2) * 6}px;top:${(i - 0.5) * h * 0.55 + (k ? h * 0.22 : 0)}px;transform:rotate(${((i * 5 + k * 3) % 7) * 3 - 9}deg)`;
      st.append(e);
    }
  }
  const x0 = -sw - 60;
  const x1 = W + 60;
  void frames(2).then(() => {
    an(st, [{ transform: `translateX(${x0}px)` }, { transform: `translateX(${x1}px)` }], MS, EASE).onfinish = () => {
      g.remove();
      c.remove();
    };
    an(win, [{ transform: `translateX(${x0 + sw / 2}px)` }, { transform: `translateX(${x1 + sw / 2}px)` }], MS, EASE);
    an(d, [{ transform: `translateX(${-x0 - sw / 2}px)` }, { transform: `translateX(${-x1 - sw / 2}px)` }], MS, EASE);
  });
}
