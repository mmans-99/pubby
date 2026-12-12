/**
 * 9br.A: the trimmed theme-music files (src/pwa/music/<set>/<part>.mp3, made by testbed/tools/encode_music.mjs).
 * Each file starts at the original's startAt, so the loop points here are already shifted by startAt.
 * gainDb is the level the player applies (10 ** (gainDb / 20)). Times in seconds, 3 decimals.
 */

import type { Track } from './music.ts';
import type { MusicSet } from './musicset.ts';

export interface LoopInfo {
  loopStart: number;
  loopEnd: number;
  gainDb: number;
}

export const MUSIC_LOOPS: Record<MusicSet, Record<Track, LoopInfo>> = {
  fireside: {
    menu: { loopStart: 37.013, loopEnd: 151.696, gainDb: -2.1 },
    play: { loopStart: 26.669, loopEnd: 96.351, gainDb: -1.6 },
    ultimate: { loopStart: 45.836, loopEnd: 109.23, gainDb: -0.9 },
    results: { loopStart: 36.386, loopEnd: 72.612, gainDb: -2.2 },
  },
  '80s': {
    menu: { loopStart: 31.974, loopEnd: 95.961, gainDb: -2.4 },
    play: { loopStart: 48.321, loopEnd: 120.33, gainDb: -3 },
    ultimate: { loopStart: 25.704, loopEnd: 110.41, gainDb: -2.4 },
    results: { loopStart: 16.138, loopEnd: 38.635, gainDb: 0.4 },
  },
  rock: {
    menu: { loopStart: 8.263, loopEnd: 50.583, gainDb: 1.2 },
    play: { loopStart: 8.429, loopEnd: 30.948, gainDb: 2.1 },
    ultimate: { loopStart: 5.224, loopEnd: 52.571, gainDb: -0.4 },
    results: { loopStart: 26.968, loopEnd: 87.209, gainDb: -0.3 },
  },
  synth: {
    menu: { loopStart: 10.704, loopEnd: 55.569, gainDb: -0.9 },
    play: { loopStart: 34.249, loopEnd: 95.188, gainDb: -0.2 },
    ultimate: { loopStart: 18.526, loopEnd: 55.491, gainDb: 4 },
    results: { loopStart: 3.553, loopEnd: 131.593, gainDb: -1.6 },
  },
  techno: {
    menu: { loopStart: 14.698, loopEnd: 37.198, gainDb: 4.9 },
    play: { loopStart: 17.903, loopEnd: 40.403, gainDb: 2.1 },
    ultimate: { loopStart: 38.615, loopEnd: 68.615, gainDb: 1.9 },
    results: { loopStart: 31.533, loopEnd: 106.532, gainDb: 1.6 },
  },
};

export const MUSIC_SETS = Object.keys(MUSIC_LOOPS) as MusicSet[];

/** Every file the app can play, as a path relative to the page (dist/music/<set>/<part>.mp3). */
export const MUSIC_PATHS: string[] = MUSIC_SETS.flatMap((set) =>
  (Object.keys(MUSIC_LOOPS[set]) as Track[]).map((part) => `music/${set}/${part}.mp3`),
);
