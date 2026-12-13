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

export type PlayStyleId = 'schemer' | 'speedster' | 'folder' | 'crafty' | 'tortoise';
export type PlayStyleChoice = PlayStyleId | 'random';

export interface PlayStyle {
  readonly id: PlayStyleId;
  /** Shown in setup and the lobby. */
  readonly name: string;
  /** One line under the setup list. */
  readonly line: string;
  /** The card-search level the style's brain uses. 9bp.L.5 (4.2.0): Schemer, Speedster and Wildcard are Hard; Tortoise stays Normal. */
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
  /** 9bp.K.1 (4.2.0): extra chance to give up a last two, added to the Final two bar (Wildcard 0.15; others 0). */
  readonly forfeitExtra: number;
  /** 9bp.L.1 (4.2.0): how often a lead habit replaces the brain's choice (0.35 for every style; play unchanged). */
  readonly habit: number;
}

/** CODE.md 9bm.B.3: the default lead-habit rate, used as every style's `habit` (9bp.L.1). */
export const STYLE_HABIT = 0.35;

const STYLES: Readonly<Record<PlayStyleId, PlayStyle>> = {
  schemer: {
    id: 'schemer',
    name: 'The Schemer',
    line: 'Watches hands, saves high cards for late.',
    base: 'hard',
    think: { lead: 3100, follow: 1600, slap: 1600 },
    leadHigh: { early: 0.34, mid: 0.15, late: 0.14 },
    leadLow: 0.43,
    voidSlip: 0.07,
    overTop: 0.04,
    slapHigh: 0,
    slapShort: 0.09,
    jokerEarly: 0,  // 9bt.C (4.5.0): was 0.5; the user saw 9 jokers in one game
    askMaxCards: 12,
    watchChance: 1.0,
    agreeWatch: 0.59,
    dealYesK: -0.60,  // 9bp.F item 1: worst 25% of hands
    dealCallC: 0.52,
    forfeitExtra: 0,
    habit: STYLE_HABIT,
  },
  speedster: {
    id: 'speedster',
    name: 'The Speedster',
    line: 'Fast, leads low, takes risks.',
    base: 'hard',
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
    dealYesK: -0.60,  // 9bp.F item 1: worst 25% of hands
    dealCallC: 0.68,
    forfeitExtra: 0,
    habit: STYLE_HABIT,
  },
  folder: {
    id: 'folder',
    name: 'The Wildcard',
    line: 'Gives up a lost round, likes Deal again, plays it safe.',
    base: 'hard',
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
    dealYesK: -0.60,  // 9bp.F item 1: worst 25% of hands
    dealCallC: 1.00,
    forfeitExtra: 0.15,
    habit: STYLE_HABIT,
  },
  // 9bt.D (4.5.0, PROJECT.md 12ao): copied from the new player in the 12 Dec games (seat P4, 31 rounds), same formulas as 9bm.A.
  crafty: {
    id: 'crafty',
    name: 'The Crafty One',
    line: 'Slow and patient, leads low, throws big cards away on slaps.',
    base: 'hard',
    think: { lead: 4600, follow: 2000, slap: 2600 },
    leadHigh: { early: 0.21, mid: 0.08, late: 0 },
    leadLow: 0.62,
    voidSlip: 0.11,
    overTop: 0.04,
    slapHigh: 0.32,
    slapShort: 0,
    jokerEarly: 0,
    askMaxCards: 8,
    watchChance: 0.05,
    agreeWatch: 1.0,
    dealYesK: -0.60,
    dealCallC: 1.00,
    forfeitExtra: 0,
    habit: STYLE_HABIT,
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
    forfeitExtra: 0,
    habit: STYLE_HABIT,
  },
};

export const PLAY_STYLE_IDS: readonly PlayStyleId[] = ['schemer', 'speedster', 'folder', 'crafty', 'tortoise'];
export const ASK_CHANCE_MULT = 2;  // CODE.md 9bm.B.5

/** The style with this id. */
export function playStyle(id: PlayStyleId): PlayStyle {
  return overrides[id] ?? STYLES[id];
}

/** Testbed-only overrides (set by tweakPlayStyle). */
const overrides: Partial<Record<PlayStyleId, PlayStyle>> = {};

/**
 * 9bp.K.2 (4.2.0): testbed only (ai_arena --tweak); the game never calls it. Replaces one style's entry with a copy
 * where the dotted `field` (e.g. `leadHigh.early`, `askMaxCards`, `overTop`, `forfeitExtra`, `habit`) is set to
 * `value`. 9bp.L.1 (4.2.0): `base` takes the string `normal` or `hard`. Throws on an unknown field or a bad value.
 */
export function tweakPlayStyle(id: PlayStyleId, field: string, value: number | string): void {
  const base = overrides[id] ?? STYLES[id];
  const copy: Record<string, unknown> = JSON.parse(JSON.stringify(base));
  const path = field.split('.');
  let node: Record<string, unknown> = copy;
  for (let i = 0; i < path.length - 1; i++) {
    const next = node[path[i] as string];
    if (typeof next !== 'object' || next === null) throw new Error(`tweakPlayStyle: unknown field "${field}" for ${id}`);
    node = next as Record<string, unknown>;
  }
  const last = path[path.length - 1] as string;
  if (path.length === 1 && last === 'base') {
    if (value !== 'normal' && value !== 'hard') throw new Error(`tweakPlayStyle: base must be normal or hard (got ${String(value)})`);
  } else if (typeof node[last] !== 'number' || typeof value !== 'number') {
    throw new Error(`tweakPlayStyle: unknown field "${field}" for ${id}`);
  }
  node[last] = value;
  overrides[id] = copy as unknown as PlayStyle;
}

/**
 * 9bp.B (4.2.0): the styles a computer can be given. Random style picks only from these (Tortoise hidden; code kept).
 */
export const SHOWN_PLAY_STYLES: readonly PlayStyleId[] = ['schemer', 'speedster', 'folder', 'crafty'];

/** A setup choice in play: Random picks one of the shown styles with equal chances. */
export function resolvePlayStyle(choice: PlayStyleChoice, rng: Rng): PlayStyleId {
  if (choice !== 'random') return choice;
  const i = Math.min(SHOWN_PLAY_STYLES.length - 1, Math.floor(rng() * SHOWN_PLAY_STYLES.length));
  return SHOWN_PLAY_STYLES[i] as PlayStyleId;
}

/** True for the five values a setup or lobby choice may hold. Anything else is dropped (CODE.md 9bm.D.2). */
export function isPlayStyleChoice(v: unknown): v is PlayStyleChoice {
  return v === 'random' || (typeof v === 'string' && (PLAY_STYLE_IDS as readonly string[]).includes(v));
}

/**
 * 9bp.B (4.2.0): one chip per computer. 'hard' is Classic Hard (no style; a seat with no `play` is Hard).
 * The tap order is Random style, the three shown styles, then Hard, then back to Random style.
 */
export type SeatChip = PlayStyleChoice | 'hard';
export const SEAT_CHIPS: readonly SeatChip[] = ['random', ...SHOWN_PLAY_STYLES, 'hard'];

/** The label on a seat chip: "Random style", the style's name, or "Hard". */
export function seatChipLabel(c: SeatChip): string {
  if (c === 'random') return 'Random style';
  if (c === 'hard') return 'Hard';
  return playStyle(c).name;
}

/** The chip after `c` in the tap order (anything not on the chip list goes to Random style). */
export function nextSeatChip(c: SeatChip): SeatChip {
  const i = SEAT_CHIPS.indexOf(c);
  return SEAT_CHIPS[(i + 1) % SEAT_CHIPS.length] ?? 'random';
}

/** The chip a computer shows: a style choice, or Hard when it has no style. */
export function chipOf(play: PlayStyleChoice | undefined): SeatChip {
  return play === undefined ? 'hard' : play;
}

/** The one-line help for each shown style under the setup list (9bp.B.7). */
export function shownStyleLines(): readonly { name: string; line: string }[] {
  return SHOWN_PLAY_STYLES.map((id) => ({ name: playStyle(id).name, line: playStyle(id).line }));
}
