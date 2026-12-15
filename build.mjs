// Builds the Pubby app into dist/:
//   index.html             the whole game in one self-contained page
//   manifest.webmanifest   lets phones install Pubby on the home screen
//   sw.js                  service worker that keeps the app for offline play
//   icons/                 app icons (PNGs are pre-rendered from icon.svg)
// The UI is plain TypeScript (no framework). esbuild bundles src/main.ts with
// the rules engine and session layer, and the styles are inlined. dist/ is
// what GitHub Pages serves (.github/workflows/pages.yml).
// Usage: npm run build   (needs esbuild)
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { copyFileSync, cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const dist = join(root, 'dist');
const pwa = join(root, 'src/pwa');

// Full version from package.json ("2.29.0"). The app shows it whole (CODE.md 9x.1);
// online rooms still compare MAJOR.MINOR (src/ui/version.ts).
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const appVersion = pkg.version;

const result = await build({
  entryPoints: [join(root, 'src/main.ts')],
  bundle: true,
  format: 'iife',
  target: 'es2020',
  minify: true,
  // .mp3: the recorded sounds are bytes in the page (CODE.md 9bj.A), so the app works offline.
  loader: { '.md': 'text', '.mp3': 'binary' },
  define: {
    __PUBBY_VERSION__: JSON.stringify(appVersion),
    // The room server (CODE.md 9r.5.1). PUBBY_SERVER overrides it for a test build.
    __PUBBY_SERVER__: JSON.stringify(process.env.PUBBY_SERVER ?? 'https://pubby-rooms.mmans99.workers.dev'),
    // 9bl.H.3: the test build (PUBBY_TEST=1 npm run build) shows "Show all pop-ups" in Settings. The real app: false.
    __PUBBY_TEST__: JSON.stringify(process.env.PUBBY_TEST === '1'),
  },
  write: false,
});
const js = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
// 9bl.A: the bundled fonts (SIL Open Font License, src/ui/fonts/) go into the page as base64, so
// the app works offline and the service worker needs nothing extra.
const FONTS = [
  ['Fraunces', 'fraunces-latin-wght-normal.woff2', '100 900', 'normal'],
  ['Fraunces', 'fraunces-latin-wght-italic.woff2', '100 900', 'italic'],
  ['Figtree', 'figtree-latin-wght-normal.woff2', '300 900', 'normal'],
  ['Bricolage Grotesque', 'bricolage-grotesque-latin-wght-normal.woff2', '200 800', 'normal'],
  ['Josefin Sans', 'josefin-sans-latin-wght-normal.woff2', '100 700', 'normal'],
  ['Alfa Slab One', 'alfa-slab-one-latin-400-normal.woff2', '400', 'normal'],
  ['Limelight', 'limelight-latin-400-normal.woff2', '400', 'normal'],
  // 9br.E.4 (4.3.0): Neon 80s and Warehouse.
  ['Righteous', 'righteous-latin-400-normal.woff2', '400', 'normal'],
  ['Outfit', 'outfit-latin-wght-normal.woff2', '100 900', 'normal'],
  ['Archivo Black', 'archivo-black-latin-400-normal.woff2', '400', 'normal'],
  ['Space Grotesk', 'space-grotesk-latin-wght-normal.woff2', '300 700', 'normal'],
  // 9bw.A.3 (5.0.0): the classic logo and the slap words (a subset of Bangers, OFL).
  ['Bangers', 'bangers-subset.woff2', '400', 'normal'],
];
const fontRules = FONTS.map(([family, file, weight, style]) => {
  const b64 = readFileSync(join(root, 'src/ui/fonts', file)).toString('base64');
  return `@font-face{font-family:'${family}';font-style:${style};font-weight:${weight};font-display:swap;src:url(data:font/woff2;base64,${b64}) format('woff2');}`;
}).join('\n');
const css = readFileSync(join(root, 'src/ui/styles.css'), 'utf8').replace('/*FONTS*/', () => fontRules);
const html = readFileSync(join(root, 'src/index.html'), 'utf8')
  .replace('/*STYLES*/', () => css)
  .replace('/*BUNDLE*/', () => js);

rmSync(dist, { recursive: true, force: true });
mkdirSync(join(dist, 'icons'), { recursive: true });
writeFileSync(join(dist, 'index.html'), html);

// Static files, copied as they are.
const icons = ['icon.svg', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
for (const f of icons) copyFileSync(join(pwa, f), join(dist, 'icons', f));
copyFileSync(join(pwa, 'manifest.webmanifest'), join(dist, 'manifest.webmanifest'));
// 9br.B.1 (4.3.0): the theme music files (src/pwa/music/<set>/<part>.mp3). They are not in the page or in the
// service worker's SHELL list: sw.js saves them into its own music cache as the app downloads them.
cpSync(join(pwa, 'music'), join(dist, 'music'), { recursive: true });
// 9bs.B (4.4.0): the picture cards (src/pwa/cards/<theme>/<name>.webp). Same as the music: not in the SHELL list;
// sw.js saves them into its own cards cache as the app downloads them (src/ui/carddownload.ts).
cpSync(join(pwa, 'cards'), join(dist, 'cards'), { recursive: true });

// Everything the service worker saves for offline play. './' is the app page.
const shell = ['./', 'manifest.webmanifest', ...icons.map((f) => `icons/${f}`)];

// Version = hash of every shell file, so any change makes a new cache.
const hash = createHash('sha256');
hash.update(html);
hash.update(readFileSync(join(dist, 'manifest.webmanifest')));
for (const f of icons) hash.update(readFileSync(join(dist, 'icons', f)));
const version = hash.digest('hex').slice(0, 12);

const sw = readFileSync(join(pwa, 'sw.js'), 'utf8')
  .replace("'__VERSION__'", () => JSON.stringify(version))
  .replace('__SHELL__', () => JSON.stringify(shell));
writeFileSync(join(dist, 'sw.js'), sw);

console.log(`Pubby v${appVersion}. dist/ written: index.html (${(html.length / 1024).toFixed(1)} KB), sw.js, manifest, ${icons.length} icons; version ${version}`);
