/**
 * 9br.C.1 (4.3.0): which music set goes with the table style, or the one the player picked in Settings › Music.
 * Pure, like src/ui/theme.ts. The choice is kept on this phone under its own key. Storage may be missing (checks run
 * under node), in which case the choice lasts for the visit only. Nothing here goes over the network or into saved
 * games or recordings.
 */

import type { Theme } from '../ui/theme.ts';

export type MusicSet = 'fireside' | '80s' | 'rock' | 'synth' | 'techno';
export type MusicChoice = 'match' | MusicSet;

const KEY = 'pubby.music.v1';

/** Anything unknown or missing becomes 'match' (the set follows the table style). */
export function normalizeMusicChoice(x: unknown): MusicChoice {
  return x === 'fireside' || x === '80s' || x === 'rock' || x === 'synth' || x === 'techno' ? x : 'match';
}

function load(): MusicChoice {
  try {
    return normalizeMusicChoice(localStorage.getItem(KEY));
  } catch {
    return 'match';
  }
}

let current: MusicChoice = load();

/** The choice made in Settings › Music (default: match the table style). */
export function musicChoice(): MusicChoice {
  return current;
}

export function setMusicChoice(c: MusicChoice): void {
  current = normalizeMusicChoice(c);
  try {
    localStorage.setItem(KEY, current);
  } catch {
    /* storage full or blocked: the choice still holds for this visit */
  }
}

/** The set a table style brings with it. */
export function setForTheme(t: Theme): MusicSet {
  switch (t) {
    case 'pub': return 'rock';
    case 'modern': return 'synth';
    case 'neon': return '80s';
    case 'warehouse': return 'techno';
    case 'classic':
    case 'deco':
    default: return 'fireside';
  }
}

/** The set to play now: the table style's set, unless the player chose one in Settings › Music. */
export function chosenSet(t: Theme, choice: MusicChoice): MusicSet {
  return choice === 'match' ? setForTheme(t) : choice;
}
