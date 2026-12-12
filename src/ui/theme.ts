/**
 * 9bl.B (4.0.0): the table style the player picked in Settings › Table style, kept on this phone. It lives under
 * its own key, like the computer-player style (src/ai/style.ts). Default Classic ('classic', 9bl.H.4) for everyone without a saved choice. Storage may be missing (checks run under node), in which case the
 * choice lasts for the visit only. Nothing here goes over the network or into saved games.
 */

export type Theme = 'classic' | 'pub' | 'modern' | 'deco' | 'neon' | 'warehouse';

export const THEMES: readonly Theme[] = ['classic', 'pub', 'modern', 'deco', 'neon', 'warehouse'];

const KEY = 'pubby.theme.v1';

/** Anything unknown or missing becomes Classic (9bl.H.4: the default). */
export function normalizeTheme(x: unknown): Theme {
  return x === 'pub' || x === 'modern' || x === 'deco' || x === 'neon' || x === 'warehouse' ? x : 'classic';
}

function load(): Theme {
  try {
    return normalizeTheme(localStorage.getItem(KEY));
  } catch {
    return 'classic';
  }
}

let current: Theme = load();

/** The style chosen on this phone (Classic unless the player picked another). */
export function theme(): Theme {
  return current;
}

export function setTheme(t: Theme): void {
  current = normalizeTheme(t);
  try {
    localStorage.setItem(KEY, current);
  } catch {
    /* storage full or blocked: the choice still holds for this visit */
  }
}

/** Sets <html data-theme>, which the CSS variables in styles.css read. */
export function applyTheme(): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.theme = current;
}
