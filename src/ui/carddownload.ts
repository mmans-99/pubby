/**
 * 9bs.B.3 (4.4.0): downloads every card picture once, with the app. Five seconds after the app starts, the page
 * fetches each picture the service worker does not have yet (src/pwa/sw.js keeps them in pubby-cards-v1). The
 * style in use comes first. One file at a time; it stops while the page is hidden and carries on when it is shown
 * again. A failed file is skipped and tried again the next time the app opens. Nothing on screen, and the app never
 * waits for it. Without a service worker (some test pages) it does nothing: the faces load as they are shown.
 * A copy of src/audio/musicdownload.ts for the card pictures.
 */

import { CARD_PATHS } from './cardfiles.ts';
import type { Theme } from './theme.ts';

const CARD_CACHE = 'pubby-cards-v1';
const DELAY_MS = 5000;

function waitVisible(): Promise<void> {
  return new Promise((resolve) => {
    const onVis = (): void => {
      if (!document.hidden) {
        document.removeEventListener('visibilitychange', onVis);
        resolve();
      }
    };
    document.addEventListener('visibilitychange', onVis);
  });
}

async function downloadAll(first: () => Theme): Promise<void> {
  if (typeof caches === 'undefined' || !navigator.serviceWorker?.controller) return;
  const cache = await caches.open(CARD_CACHE);
  // The style in use first, then the rest in the order of CARD_PATHS.
  const prefix = `cards/${first()}/`;
  const paths = [...CARD_PATHS].sort((a, b) => Number(!a.startsWith(prefix)) - Number(!b.startsWith(prefix)));
  for (const path of paths) {
    const url = new URL(path, document.baseURI).href;
    if (document.hidden) await waitVisible();
    try {
      if (await cache.match(url)) continue;
      const res = await fetch(url);
      // Reading the body lets the service worker finish saving the copy.
      if (res.ok) await res.arrayBuffer();
    } catch {
      /* skipped: tried again the next time the app opens */
    }
  }
}

/** Starts the background download (once per app start). `first` gives the style to download first. */
export function startCardDownload(first: () => Theme): void {
  if (typeof window === 'undefined') return;
  window.setTimeout(() => { void downloadAll(first); }, DELAY_MS);
}
