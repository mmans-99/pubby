/**
 * 9bm.A (3.x, PROJECT.md 12ak, CODE.md 9bm.A): the four play styles for computer players. Each style copies one
 * real player's habits and skill from the recordings (numbers from one-off scripts, not in the repo). Pure: no
 * storage, no UI. Names describe the play; no real names appear here.
 *
 * Where the numbers come from: lead think = the recorded lead median less 0.6 s (the recorded computer's leads were
 * about 0.6 s over its think time, from the trick animation); follow and slap = the recorded medians. voidSlip,
 * overTop and slapHigh are the recorded rate less what Like people already does (Like people: void leads 6%, over
 * the top 5%, highest-card slaps 81%). dealYesK and dealCallC were set (2026-12-12) from 20,000 seeded 10-card hands
 * (5 players, jokers on) so the yes and call rates hit the targets in CODE.md 9bm.E.1.
 */

import type { Rng } from '../rules/rng.ts';

export type PlayStyleId = 'schemer' | 'speedster' | 'folder' | 'tortoise';
export type PlayStyleChoice = PlayStyleId | 'random';

export interface PlayStyle {
  readonly id: PlayStyleId;
  /** Shown in setup and the lobby. */
  readonly name: string;
  /** One line under the setup list. */
  readonly line: string;
  readonly base: 'normal' | 'hard';
  /** Median ms, before the speed setting. */
  readonly think: { lead: number; follow: number; slap: number };
  /** Share of leads J or higher, by phase of the round. */
  readonly leadHigh: { early: number; mid: number; late: number };
  /** Share of leads 6 or lower. */
  readonly leadLow: number;
  /** Chance to lead into a suit someone is known to be missing (mistake). */
  readonly voidSlip: number;
  /** Chance to go over the top card when someone after is known void (mistake). */
  readonly overTop: number;
  /** Chance to slap with my highest card (in place of the engine's slap card). */
  readonly slapHigh: number;
  /** Chance to slap from my shortest suit instead (Schemer only). */
  readonly slapShort: number;
  /** Chance to play a joker on a risky lead with 9+ cards. */
  readonly jokerEarly: number;
  /** Asks for cards with this many cards or fewer. */
  readonly askMaxCards: number;
  /** Chance per round to ask to watch once out. 9bn.C (4.1.0): unused now, computers never ask to watch (kept in the data). */
  readonly watchChance: number;
  /** Chance to let someone watch. */
  readonly agreeWatch: number;
  /** Deal again vote line (CODE.md 9bm.B.6). */
  readonly dealYesK: number;
  /** Deal again call line (CODE.md 9bm.B.6). */
  readonly dealCallC: number;
  /** Folder (CODE.md 9bm.B.7). */
  readonly forfeitMore: boolean;
}

const STYLES: Readonly<Record<PlayStyleId, PlayStyle>> = {
  schemer: {
    id: 'schemer',
    name: 'The Schemer',
    line: 'Watches hands, saves high cards for late, plays jokers early.',
    base: 'hard',
    think: { lead: 3100, follow: 1600, slap: 1600 },
    leadHigh: { early: 0.34, mid: 0.15, late: 0.14 },
    leadLow: 0.43,
    voidSlip: 0.07,
    overTop: 0.04,
    slapHigh: 0,
    slapShort: 0.09,
    jokerEarly: 0.5,
    askMaxCards: 12,
    watchChance: 1.0,
    agreeWatch: 0.59,
    dealYesK: 0.70,
    dealCallC: 0.52,
    forfeitMore: false,
  },
  speedster: {
    id: 'speedster',
    name: 'The Speedster',
    line: 'Fast, leads low, takes risks.',
    base: 'normal',
    think: { lead: 2000, follow: 1100, slap: 1100 },
    leadHigh: { early: 0.31, mid: 0.15, late: 0.10 },
    leadLow: 0.52,
    voidSlip: 0.06,
    overTop: 0.18,
    slapHigh: 0.21,
    slapShort: 0,
    jokerEarly: 0,
    askMaxCards: 9,
    watchChance: 1.0,
    agreeWatch: 0.88,
    dealYesK: 0.89,
    dealCallC: 0.68,
    forfeitMore: false,
  },
  folder: {
    id: 'folder',
    name: 'The Folder',
    line: 'Gives up a lost round, likes Deal again, plays it safe.',
    base: 'normal',
    think: { lead: 3300, follow: 1600, slap: 1400 },
    leadHigh: { early: 0.25, mid: 0.19, late: 0.09 },
    leadLow: 0.57,
    voidSlip: 0.03,
    overTop: 0,
    slapHigh: 0.26,
    slapShort: 0,
    jokerEarly: 0,
    askMaxCards: 10,
    watchChance: 0.25,
    agreeWatch: 1.0,
    dealYesK: 1.38,
    dealCallC: 1.00,
    forfeitMore: true,
  },
  tortoise: {
    id: 'tortoise',
    name: 'The Tortoise',
    line: 'Slow and careful, slaps with big cards.',
    base: 'normal',
    think: { lead: 7000, follow: 2500, slap: 3200 },
    leadHigh: { early: 0.16, mid: 0.14, late: 0.10 },
    leadLow: 0.62,
    voidSlip: 0.17,
    overTop: 0.01,
    slapHigh: 0.89,
    slapShort: 0,
    jokerEarly: 0.5,
    askMaxCards: 10,
    watchChance: 0.05,
    agreeWatch: 0.94,
    dealYesK: 1.42,
    dealCallC: 1.00,
    forfeitMore: false,
  },
};

export const PLAY_STYLE_IDS: readonly PlayStyleId[] = ['schemer', 'speedster', 'folder', 'tortoise'];
export const STYLE_HABIT = 0.35;  // CODE.md 9bm.B.3
export const ASK_CHANCE_MULT = 2;  // CODE.md 9bm.B.5

/** The style with this id. */
export function playStyle(id: PlayStyleId): PlayStyle {
  return STYLES[id];
}

/** A setup choice in play: Random picks one of the four styles with equal chances. */
export function resolvePlayStyle(choice: PlayStyleChoice, rng: Rng): PlayStyleId {
  if (choice !== 'random') return choice;
  const i = Math.min(PLAY_STYLE_IDS.length - 1, Math.floor(rng() * PLAY_STYLE_IDS.length));
  return PLAY_STYLE_IDS[i] as PlayStyleId;
}

/** True for the five values a setup or lobby choice may hold. Anything else is dropped (CODE.md 9bm.D.2). */
export function isPlayStyleChoice(v: unknown): v is PlayStyleChoice {
  return v === 'random' || (typeof v === 'string' && (PLAY_STYLE_IDS as readonly string[]).includes(v));
}

/** The setup and lobby order for the style chip: Random first, then the four styles (CODE.md 9bm.D.1). */
export const PLAY_CHOICES: readonly PlayStyleChoice[] = ['random', ...PLAY_STYLE_IDS];

/** The label on a style chip: "Random style" or the style's name. */
export function playChoiceLabel(c: PlayStyleChoice): string {
  return c === 'random' ? 'Random style' : playStyle(c).name;
}

/** The chip after `c` in the cycle (Random after the last style). */
export function nextPlayChoice(c: PlayStyleChoice): PlayStyleChoice {
  const i = PLAY_CHOICES.indexOf(c);
  return PLAY_CHOICES[(i + 1) % PLAY_CHOICES.length] ?? 'random';
}
