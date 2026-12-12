// 9br.A: trims the 20 theme-music originals to their loop and encodes them at 80 kbps.
// Usage: node testbed/tools/encode_music.mjs <temp folder with the originals> <ffmpeg path>
// The originals are named <set in lower case>-<original part>.mp3 (fireside-playing.mp3, 80s-menu.mp3 ...).
// Writes src/pwa/music/<set>/<part>.mp3 and prints the MUSIC_LOOPS table for src/audio/musicfiles.ts.
// Never commit the originals; they stay outside the repo.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const [, , srcDir, ffmpeg] = process.argv;
if (!srcDir || !ffmpeg) {
  console.error('Usage: node testbed/tools/encode_music.mjs <originals folder> <ffmpeg path>');
  process.exit(1);
}
const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const loops = JSON.parse(readFileSync(join(root, 'design/music-styles/loops.json'), 'utf8'));
const SETS = { Fireside: 'fireside', '80s': '80s', Rock: 'rock', Synth: 'synth', Techno: 'techno' };
const PARTS = { menu: 'menu', playing: 'play', ultimate: 'ultimate', results: 'results' };
const r3 = (x) => Math.round(x * 1000) / 1000;
const lines = [];
let total = 0;

for (const [setName, setDir] of Object.entries(SETS)) {
  for (const [origPart, part] of Object.entries(PARTS)) {
    const L = loops[setName][origPart];
    const input = join(srcDir, `${setDir}-${origPart}.mp3`);
    const outDir = join(root, 'src/pwa/music', setDir);
    mkdirSync(outDir, { recursive: true });
    const out = join(outDir, `${part}.mp3`);
    const end = L.loopEnd + 0.1;
    // -ss/-t instead of -ss/-to: same span (startAt to loopEnd + 0.1 s), no ambiguity about what -to counts from.
    execFileSync(ffmpeg, ['-y', '-v', 'error', '-i', input, '-ss', String(L.startAt), '-t', String(r3(end - L.startAt)),
      '-c:a', 'libmp3lame', '-b:a', '80k', '-ar', '44100', '-ac', '2', out], { stdio: 'inherit' });
    const size = readFileSync(out).length;
    total += size;
    const ls = r3(L.loopStart - L.startAt);
    const le = r3(L.loopEnd - L.startAt);
    lines.push(`  ${setDir}: { ${part}: { loopStart: ${ls.toFixed(3)}, loopEnd: ${le.toFixed(3)}, gainDb: ${L.gainDb} } },  // ${setName} ${origPart}, ${(size / 1024).toFixed(0)} KB`);
  }
}
console.log(lines.join('\n'));
console.log(`total ${(total / 1048576).toFixed(2)} MB`);
