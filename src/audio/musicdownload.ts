/**
 * 9br.C.7 (4.3.0): downloads every theme music file once, with the app. Five seconds after the app starts, the page
 * fetches each file the service worker does not have yet (src/pwa/sw.js keeps them in pubby-music-v1). The set in use
 * comes first. One file at a time; it stops while the page is hidden and carries on when it is shown again. A failed
 * file is skipped and tried again the next time the app opens. Nothing on screen, and the app never waits for it.
 * Without a service worker (some test pages) it does nothing: the player fetches only the file it is about to play.
 */

import { MUSIC_PATHS } from './musicfiles.ts';
import type { MusicSet } from './musicset.ts';

const MUSIC_CACHE = 'pubby-music-v1';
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

async function downloadAll(first: () => MusicSet): Promise<void> {
  if (typeof caches === 'undefined' || !navigator.serviceWorker?.controller) return;
  const cache = await caches.open(MUSIC_CACHE);
  // The set in use first, then the rest in the order of MUSIC_PATHS.
  const set = first();
  const paths = [...MUSIC_PATHS].sort((a, b) => Number(!a.startsWith(`music/${set}/`)) - Number(!b.startsWith(`music/${set}/`)));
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

/** Starts the background download (once per app start). `first` gives the set to download first. */
export function startMusicDownload(first: () => MusicSet): void {
  if (typeof window === 'undefined') return;
  window.setTimeout(() => { void downloadAll(first); }, DELAY_MS);
}
