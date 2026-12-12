// Pubby service worker: keeps a copy of the app on the phone so it opens with
// no network. build.mjs fills in VERSION (a hash of the built files), so every
// new build is a new cache and the phone picks up the update by itself.
//
// Strategy: cache first, then refresh in the background. Opening the app never
// waits for the network. A new version is downloaded while you play and is
// used the next time the app is opened. Old caches are deleted on activate.
// Saved games and profiles live in localStorage, not here, so updates never
// touch them.
const VERSION = '__VERSION__';
const CACHE = `pubby-${VERSION}`;
const SHELL = __SHELL__;
// 9br.B.2 (4.3.0): the theme music (dist/music/<set>/<part>.mp3) has its own cache. It is filled as the app
// downloads the files (src/audio/musicdownload.ts); nothing here fetches music on its own.
// If a music file ever changes, rename this cache to pubby-music-v2 (the old one is then deleted, below).
const MUSIC_CACHE = 'pubby-music-v1';
// 9bs.B (4.4.0): the picture cards (dist/cards/<theme>/<name>.webp) have their own cache, filled the same way
// (src/ui/carddownload.ts). If a card picture ever changes, rename this cache to pubby-cards-v2.
const CARD_CACHE = 'pubby-cards-v1';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k.startsWith('pubby-') && k !== CACHE && !k.startsWith('pubby-music-') && !k.startsWith('pubby-cards-')).map((k) => caches.delete(k)),
      ))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // 9bs.B: card pictures are cache first, like the music; a miss is fetched once, saved, and returned.
  if (url.pathname.includes('/cards/')) {
    event.respondWith(caches.open(CARD_CACHE).then(async (cache) => {
      const hit = await cache.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) {
        try { await cache.put(req, res.clone()); } catch { /* storage full: still show the card */ }
      }
      return res;
    }));
    return;
  }

  // 9br.B.2: music files are cache first; a miss is fetched once, saved, and returned.
  if (url.pathname.includes('/music/')) {
    event.respondWith(caches.open(MUSIC_CACHE).then(async (cache) => {
      const hit = await cache.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) {
        try { await cache.put(req, res.clone()); } catch { /* storage full: still play the file */ }
      }
      return res;
    }));
    return;
  }

  // Page loads (including start_url with query strings) get the cached app page.
  const isPage = req.mode === 'navigate';
  const key = isPage ? './' : req;

  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(key, { ignoreSearch: isPage });
      const fresh = fetch(req)
        .then((res) => {
          if (res.ok && !isPage) cache.put(req, res.clone());
          return res;
        })
        .catch(() => undefined);
      if (cached) {
        event.waitUntil(fresh);
        return cached;
      }
      const res = await fresh;
      return res || new Response('Pubby is offline and this file was not saved.', { status: 503 });
    }),
  );
});
