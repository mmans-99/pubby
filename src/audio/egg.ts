/**
 * Street Fighter Easter egg (CODE.md 9bj.E, 3.11.0). Pure: no DOM, no Math.random.
 * A slap made by a player with a Street Fighter name plays one of five clips, and
 * every phone picks the same clip, because the seed is public.
 */
import type { SampleName } from './engine.ts';

/** Whole words, any case. The slapper's name only; the slapped player's name does not matter. */
const EGG_NAMES = /\b(street ?fighter|ryu|ken|guile|sagat|dhalsim|chun[- ]?li|blanka|zangief|e\.? ?honda|honda|balrog|vega|bison|akuma|gouki|cammy|sakura)\b/i;

const EGG_CLIPS: readonly SampleName[] = ['sf-hadouken', 'sf-shoryuken', 'sf-yoga-fire', 'sf-tiger', 'sf-sonic-boom'];

/** FNV-1a, 32-bit: the same string always gives the same number, on every phone. */
export function hash32(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** The clip for a slap by `slapperName`, or null when that name is not a Street Fighter name. */
export function eggClip(slapperName: string, seed: string): SampleName | null {
  if (!EGG_NAMES.test(slapperName)) return null;
  return EGG_CLIPS[hash32(seed) % EGG_CLIPS.length] ?? null;
}
